import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_PRODUCT, DEFAULT_STORE_SETTINGS } from '../data/defaults';
import { fetchStorefrontData } from '../lib/firestoreService';
import type { ProductData, StoreSettings } from '../types';

interface StoreContextValue {
  product: ProductData;
  settings: StoreSettings;
  loading: boolean;
  isDefaultFallback: boolean;
  refreshStorefront: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [product, setProduct] = useState<ProductData>(DEFAULT_PRODUCT);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loading, setLoading] = useState<boolean>(true);
  const [isDefaultFallback, setIsDefaultFallback] = useState<boolean>(true);

  const refreshStorefront = useCallback(async () => {
    try {
      const result = await fetchStorefrontData();
      setProduct(result.product);
      setSettings(result.settings);
      setIsDefaultFallback(result.isDefaultFallback);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  return (
    <StoreContext.Provider
      value={{
        product,
        settings,
        loading,
        isDefaultFallback,
        refreshStorefront,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
