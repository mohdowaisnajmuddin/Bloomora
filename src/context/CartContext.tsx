import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CART_STORAGE_KEY, parseStoredCart } from '../lib/cartStorage';
import {
  calculateOptimalBundlePricing,
  formatCentsUSD,
  getProductBundlePricing,
  type BundlePricingConfig,
  type OptimalPricingResult,
} from '../lib/pricing';
import type { CartItem } from '../types';
import { useStore } from './StoreContext';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  subtotalCents: number;
  regularTotalCents: number;
  savingsCents: number;
  pricingBreakdown: OptimalPricingResult;
  bundleConfig: BundlePricingConfig;
  isDrawerOpen: boolean;
  toastMessage: string | null;
  dismissToast: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readInitialCart(): CartItem[] {
  try {
    return parseStoredCart(localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { product } = useStore();
  const [items, setItems] = useState<CartItem[]>(readInitialCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const bundleConfig = useMemo(() => getProductBundlePricing(product), [product]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [items]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (item: Omit<CartItem, 'quantity'>, quantity = 1) => {
      const safeQty = Math.max(1, Math.min(20, Math.round(quantity)));
      const normalizedUnitCents = bundleConfig.soloPriceCents;
      const existingQty = items.find((i) => i.productId === item.productId)?.quantity ?? 0;
      const nextTotalQty = Math.min(20, existingQty + safeQty);
      const nextPricing = calculateOptimalBundlePricing(nextTotalQty, bundleConfig);

      setItems((prev) => {
        const existing = prev.find((i) => i.productId === item.productId);
        if (existing) {
          return prev.map((i) =>
            i.productId === item.productId
              ? {
                  ...i,
                  ...item,
                  unitPriceCents: normalizedUnitCents,
                  quantity: Math.min(20, i.quantity + safeQty),
                }
              : i
          );
        }
        return [...prev, { ...item, unitPriceCents: normalizedUnitCents, quantity: safeQty }];
      });

      showToast(
        `Added ${safeQty} × ${item.name} · ${nextPricing.activeTierLabel} (${formatCentsUSD(
          nextPricing.finalTotalCents
        )})`
      );
      setIsDrawerOpen(true);
    },
    [bundleConfig, items, showToast]
  );

  const removeItem = useCallback(
    (productId: string) => {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      showToast('Removed item from your cart');
    },
    [showToast]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      const clamped = Math.min(20, Math.round(quantity));
      setItems((prev) =>
        prev.map((i) =>
          i.productId === productId
            ? { ...i, unitPriceCents: bundleConfig.soloPriceCents, quantity: clamped }
            : i
        )
      );
    },
    [bundleConfig.soloPriceCents]
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const pricingBreakdown = useMemo(
    () => calculateOptimalBundlePricing(totalItems, bundleConfig),
    [totalItems, bundleConfig]
  );

  const subtotalCents = pricingBreakdown.finalTotalCents;
  const regularTotalCents = pricingBreakdown.regularTotalCents;
  const savingsCents = pricingBreakdown.savingsCents;
  const subtotal = subtotalCents / 100;

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal,
        subtotalCents,
        regularTotalCents,
        savingsCents,
        pricingBreakdown,
        bundleConfig,
        isDrawerOpen,
        toastMessage,
        dismissToast,
        openDrawer,
        closeDrawer,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
