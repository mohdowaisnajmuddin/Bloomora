import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BloomoraLogo } from '../components/BloomoraLogo';
import { PageMeta } from '../components/PageMeta';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  formatUSD,
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
} from '../data/defaults';
import {
  createManualOrderAdmin,
  deleteManualOrderAdmin,
  deleteWaitlistEntryAdmin,
  fetchAllCustomersAdmin,
  fetchAllOrdersAdmin,
  fetchAllWaitlistAdmin,
  initializeStoreDefaultsInFirestore,
  saveProductAdmin,
  saveStoreSettingsAdmin,
  updateCustomerProfileAdmin,
  updateManualOrderAdmin,
  updateWaitlistStatusAdmin,
} from '../lib/firestoreService';
import {
  calculateOptimalBundlePricing,
  centsToDollarsString,
  dollarsToCents,
  formatCentsUSD,
  getProductBundlePricing,
} from '../lib/pricing';
import {
  calculateOrderContributionCents,
  compareBundleEconomics,
  percentToBps,
} from '../lib/profit';
import type {
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  ProductData,
  StoreSettings,
  UserProfile,
  WaitlistEntry,
} from '../types';

type AdminTab =
  | 'overview'
  | 'product'
  | 'customers'
  | 'waitlist'
  | 'orders'
  | 'calculator'
  | 'settings';

function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    const seconds = Number((ts as { seconds: number }).seconds);
    return new Date(seconds * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return '—';
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const csv = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const EMPTY_ORDER_DRAFT: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'> = {
  orderNumber: '',
  customerUid: '',
  customerName: '',
  customerEmail: '',
  customerPhone: '',
  shippingAddress: '',
  shippingCity: '',
  shippingState: '',
  shippingPostalCode: '',
  shippingCountry: 'United States',
  productSku: 'CJJT205413801AZ',
  productTitle: 'Bloomora GalaxyGlow',
  quantity: 1,
  unitPrice: 21.5,
  sellingTotal: 21.5,
  supplierCost: 0,
  shippingCharge: 0,
  cjOrderId: '',
  trackingNumber: '',
  shippingCarrier: '',
  orderStatus: 'Pending',
  paymentStatus: 'Pending',
  adminNotes: '',
};

export function AdminPage() {
  const { user, authReady, isAdmin } = useAuth();
  const { product, settings, isDefaultFallback, refreshStorefront } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [productDraft, setProductDraft] = useState<ProductData>(product);
  const [soloPriceInput, setSoloPriceInput] = useState<string>(() =>
    centsToDollarsString(getProductBundlePricing(product).soloPriceCents)
  );
  const [duoPriceInput, setDuoPriceInput] = useState<string>(() =>
    centsToDollarsString(getProductBundlePricing(product).duoPriceCents)
  );
  const [trioPriceInput, setTrioPriceInput] = useState<string>(() =>
    centsToDollarsString(getProductBundlePricing(product).trioPriceCents)
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);

  const [customerSearch, setCustomerSearch] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<UserProfile | null>(null);

  const [waitlistSearch, setWaitlistSearch] = useState('');
  const [waitlistFilter, setWaitlistFilter] = useState<'all' | 'subscribed' | 'notified'>('all');

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderDraft, setOrderDraft] = useState(EMPTY_ORDER_DRAFT);

  // Profit Calculator State (supplier cost starts at 0.00 — never fabricated)
  const [calcScenario, setCalcScenario] = useState<'solo' | 'duo' | 'trio' | 'custom'>('duo');
  const [calcCustomQty, setCalcCustomQty] = useState('4');
  const [calcUnitProductCost, setCalcUnitProductCost] = useState('0.00');
  const [calcShippingCost, setCalcShippingCost] = useState('0.00');
  const [calcPaymentFeePct, setCalcPaymentFeePct] = useState('2.9');
  const [calcPaymentFixedFee, setCalcPaymentFixedFee] = useState('0.30');
  const [calcRefundReservePct, setCalcRefundReservePct] = useState('3.0');
  const [calcPackagingCost, setCalcPackagingCost] = useState('0.00');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setProductDraft(product);
    const pricing = getProductBundlePricing(product);
    setSoloPriceInput(centsToDollarsString(pricing.soloPriceCents));
    setDuoPriceInput(centsToDollarsString(pricing.duoPriceCents));
    setTrioPriceInput(centsToDollarsString(pricing.trioPriceCents));
  }, [product]);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadAdminRecords = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setDataLoading(true);
    try {
      const [cust, wl, ord] = await Promise.all([
        fetchAllCustomersAdmin(),
        fetchAllWaitlistAdmin(),
        fetchAllOrdersAdmin(),
      ]);
      setCustomers(cust);
      setWaitlist(wl);
      setOrders(ord);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load admin records.',
      });
    } finally {
      setDataLoading(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    void loadAdminRecords();
  }, [loadAdminRecords]);

  // Real metrics derived strictly from database records
  const metrics = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Refunded'
    );
    const revenue = activeOrders.reduce((sum, o) => sum + Number(o.sellingTotal || 0), 0);
    const supplierExpenses = activeOrders.reduce(
      (sum, o) => sum + Number(o.supplierCost || 0) + Number(o.shippingCharge || 0),
      0
    );
    const contribution = revenue - supplierExpenses;
    const netContributionCents = activeOrders.reduce((sum, o) => {
      const qty = Math.max(1, Math.round(Number(o.quantity || 1)));
      const revCents = dollarsToCents(Number(o.sellingTotal || 0));
      const totalSupplierCents = dollarsToCents(Number(o.supplierCost || 0));
      const shipCents = dollarsToCents(Number(o.shippingCharge || 0));
      const calc = calculateOrderContributionCents({
        quantity: 1,
        revenueCents: revCents,
        unitProductCostCents: totalSupplierCents,
        shippingCostCents: shipCents,
        paymentFeeBps: 290,
        paymentFixedFeeCents: 30,
        refundReserveBps: 300,
        packagingCostCents: 0,
      });
      void qty;
      return sum + calc.netContributionCents;
    }, 0);
    const pendingCount = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Submitted to Supplier', 'Processing'].includes(o.orderStatus)
    ).length;
    const shippedCount = orders.filter((o) => o.orderStatus === 'Shipped').length;
    const deliveredCount = orders.filter((o) => o.orderStatus === 'Delivered').length;

    return {
      customersTotal: customers.length,
      waitlistTotal: waitlist.length,
      ordersTotal: orders.length,
      revenue,
      supplierExpenses,
      contribution,
      netContributionAfterFees: netContributionCents / 100,
      pendingCount,
      shippedCount,
      deliveredCount,
    };
  }, [customers, waitlist, orders]);

  const calculatorAnalysis = useMemo(() => {
    const bundleConfig = getProductBundlePricing({
      ...productDraft,
      soloPriceCents: dollarsToCents(Number(soloPriceInput) || 0) || productDraft.soloPriceCents,
      duoPriceCents: dollarsToCents(Number(duoPriceInput) || 0) || productDraft.duoPriceCents,
      trioPriceCents: dollarsToCents(Number(trioPriceInput) || 0) || productDraft.trioPriceCents,
    });

    const activeQty =
      calcScenario === 'solo'
        ? 1
        : calcScenario === 'duo'
        ? 2
        : calcScenario === 'trio'
        ? 3
        : Math.max(1, Math.min(100, Math.round(Number(calcCustomQty) || 1)));

    const optimal = calculateOptimalBundlePricing(activeQty, bundleConfig);
    const unitProductCostCents = dollarsToCents(Math.max(0, Number(calcUnitProductCost) || 0));
    const shippingCostCents = dollarsToCents(Math.max(0, Number(calcShippingCost) || 0));
    const paymentFeeBps = percentToBps(Math.max(0, Number(calcPaymentFeePct) || 0));
    const paymentFixedFeeCents = dollarsToCents(Math.max(0, Number(calcPaymentFixedFee) || 0));
    const refundReserveBps = percentToBps(Math.max(0, Number(calcRefundReservePct) || 0));
    const packagingCostCents = dollarsToCents(Math.max(0, Number(calcPackagingCost) || 0));

    const activeResult = calculateOrderContributionCents({
      quantity: activeQty,
      revenueCents: optimal.finalTotalCents,
      unitProductCostCents,
      shippingCostCents,
      paymentFeeBps,
      paymentFixedFeeCents,
      refundReserveBps,
      packagingCostCents,
    });

    const tierComparison = compareBundleEconomics({
      bundleConfig,
      unitProductCostCents,
      shippingCostPerOrderCents: shippingCostCents,
      paymentFeeBps,
      paymentFixedFeeCents,
      refundReserveBps,
      packagingCostCents,
    });

    return {
      bundleConfig,
      activeQty,
      optimal,
      activeResult,
      tierComparison,
    };
  }, [
    productDraft,
    soloPriceInput,
    duoPriceInput,
    trioPriceInput,
    calcScenario,
    calcCustomQty,
    calcUnitProductCost,
    calcShippingCost,
    calcPaymentFeePct,
    calcPaymentFixedFee,
    calcRefundReservePct,
    calcPackagingCost,
  ]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.uid.toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        (c.state || '').toLowerCase().includes(q)
      );
    });
  }, [customers, customerSearch]);

  const filteredWaitlist = useMemo(() => {
    const q = waitlistSearch.trim().toLowerCase();
    return waitlist.filter((entry) => {
      if (waitlistFilter !== 'all' && entry.status !== waitlistFilter) return false;
      if (!q) return true;
      return (
        entry.email.toLowerCase().includes(q) ||
        (entry.occasionInterest || '').toLowerCase().includes(q)
      );
    });
  }, [waitlist, waitlistSearch, waitlistFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((ord) => {
      if (orderStatusFilter !== 'all' && ord.orderStatus !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q) ||
        ord.customerEmail.toLowerCase().includes(q) ||
        (ord.cjOrderId || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  // Auth & Role Guards
  if (!authReady) {
    return (
      <div className="min-h-[70vh] bg-[#080611] flex items-center justify-center text-sm text-[#C9BDD9]">
        Verifying administrator session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <>
        <PageMeta
          title="Administrator Access Required | Bloomora"
          description="Protected administrator portal for Bloomora."
        />
        <div className="min-h-[75vh] bg-[#080611] flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-[#080611] border border-[#9671C7]/35 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6 text-[#E8C6F5]" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-semibold text-white">
                Administrator Access Required
              </h1>
              <p className="text-sm text-[#C9BDD9] leading-relaxed">
                {!user
                  ? 'Please sign in with a verified administrator account to access the Bloomora dashboard.'
                  : !user.emailVerified
                  ? 'Please verify your email address before accessing administrator controls.'
                  : `Signed in as ${user.email}, which does not have administrator permissions.`}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Link
                to={user ? '/account' : '/login'}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-sm font-medium"
              >
                {user ? 'Go to Account' : 'Sign In'}
              </Link>
              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl border border-[#C9BDD9]/25 text-white text-sm font-medium"
              >
                Storefront
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Action Handlers
  const handleInitDefaults = async () => {
    setFeedback(null);
    setSaving(true);
    try {
      await initializeStoreDefaultsInFirestore();
      await refreshStorefront();
      setFeedback({
        type: 'success',
        message: 'Default GalaxyGlow catalog and store settings initialized in Firestore.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Initialization failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const soloNum = Number(soloPriceInput);
    const duoNum = Number(duoPriceInput);
    const trioNum = Number(trioPriceInput);

    if (
      !Number.isFinite(soloNum) ||
      !Number.isFinite(duoNum) ||
      !Number.isFinite(trioNum) ||
      soloNum <= 0 ||
      duoNum <= 0 ||
      trioNum <= 0 ||
      soloNum > 10000 ||
      duoNum > 10000 ||
      trioNum > 10000
    ) {
      setFeedback({
        type: 'error',
        message: 'Bundle prices must be valid USD amounts between $0.01 and $10,000.00.',
      });
      return;
    }

    const soloPriceCents = dollarsToCents(soloNum);
    const duoPriceCents = dollarsToCents(duoNum);
    const trioPriceCents = dollarsToCents(trioNum);

    setSaving(true);
    try {
      await saveProductAdmin({
        ...productDraft,
        soloPriceCents,
        duoPriceCents,
        trioPriceCents,
        price: Number((soloPriceCents / 100).toFixed(2)),
      });
      await refreshStorefront();
      setFeedback({
        type: 'success',
        message: 'Product details, bundle pricing (integer cents), and campaigns saved.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save product.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const soloNum = Number(soloPriceInput);
    const duoNum = Number(duoPriceInput);
    const trioNum = Number(trioPriceInput);

    if (
      !Number.isFinite(soloNum) ||
      !Number.isFinite(duoNum) ||
      !Number.isFinite(trioNum) ||
      soloNum <= 0 ||
      duoNum <= 0 ||
      trioNum <= 0 ||
      soloNum > 10000 ||
      duoNum > 10000 ||
      trioNum > 10000
    ) {
      setFeedback({
        type: 'error',
        message: 'Bundle prices must be valid USD amounts between $0.01 and $10,000.00.',
      });
      return;
    }

    const soloPriceCents = dollarsToCents(soloNum);
    const duoPriceCents = dollarsToCents(duoNum);
    const trioPriceCents = dollarsToCents(trioNum);

    setSaving(true);
    try {
      await Promise.all([
        saveStoreSettingsAdmin(settingsDraft),
        saveProductAdmin({
          ...productDraft,
          soloPriceCents,
          duoPriceCents,
          trioPriceCents,
          price: Number((soloPriceCents / 100).toFixed(2)),
        }),
      ]);
      await refreshStorefront();
      setFeedback({
        type: 'success',
        message: 'Store settings and bundle pricing saved and synced across the storefront.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save store settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenNewOrder = () => {
    setEditingOrderId(null);
    setOrderDraft({
      ...EMPTY_ORDER_DRAFT,
      orderNumber: `BLM-${Math.floor(1000 + Math.random() * 9000)}`,
      productSku: product.sku,
      productTitle: product.name,
      unitPrice: product.price,
      sellingTotal: product.price,
    });
    setShowOrderForm(true);
  };

  const handleOpenEditOrder = (order: OrderRecord) => {
    setEditingOrderId(order.id);
    setOrderDraft({
      orderNumber: order.orderNumber,
      customerUid: order.customerUid || '',
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone || '',
      shippingAddress: order.shippingAddress,
      shippingCity: order.shippingCity,
      shippingState: order.shippingState,
      shippingPostalCode: order.shippingPostalCode,
      shippingCountry: order.shippingCountry,
      productSku: order.productSku,
      productTitle: order.productTitle,
      quantity: order.quantity,
      unitPrice: order.unitPrice,
      sellingTotal: order.sellingTotal,
      supplierCost: order.supplierCost,
      shippingCharge: order.shippingCharge,
      cjOrderId: order.cjOrderId || '',
      trackingNumber: order.trackingNumber || '',
      shippingCarrier: order.shippingCarrier || '',
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      adminNotes: order.adminNotes || '',
    });
    setShowOrderForm(true);
  };

  const handleSaveOrder = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      if (editingOrderId) {
        await updateManualOrderAdmin(editingOrderId, orderDraft);
        setFeedback({ type: 'success', message: `Order ${orderDraft.orderNumber} updated.` });
      } else {
        await createManualOrderAdmin(orderDraft);
        setFeedback({ type: 'success', message: `Order ${orderDraft.orderNumber} created.` });
      }
      setShowOrderForm(false);
      await loadAdminRecords();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save order.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (order: OrderRecord) => {
    setFeedback(null);
    try {
      await deleteManualOrderAdmin(order.id);
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      setFeedback({ type: 'success', message: `Order ${order.orderNumber} deleted.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete order.',
      });
    }
  };

  const handleExportCustomersCsv = () => {
    downloadCsv(
      `bloomora-customers-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Auth UID',
        'Name',
        'Email',
        'Phone',
        'Shipping Address',
        'City',
        'State',
        'Postal Code',
        'Country',
        'Joined Date',
      ],
      filteredCustomers.map((c) => [
        c.uid,
        c.displayName,
        c.email,
        c.phone || '',
        c.shippingAddress || '',
        c.city || '',
        c.state || '',
        c.postalCode || '',
        c.country || 'United States',
        formatTimestamp(c.createdAt),
      ])
    );
  };

  const handleSaveCustomerEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setFeedback(null);
    setSaving(true);
    try {
      await updateCustomerProfileAdmin(editingCustomer.uid, {
        email: editingCustomer.email,
        displayName: editingCustomer.displayName,
        phone: editingCustomer.phone,
        shippingAddress: editingCustomer.shippingAddress,
        city: editingCustomer.city,
        state: editingCustomer.state,
        postalCode: editingCustomer.postalCode,
        country: editingCustomer.country,
      });
      setCustomers((prev) =>
        prev.map((c) => (c.uid === editingCustomer.uid ? editingCustomer : c))
      );
      setEditingCustomer(null);
      setFeedback({ type: 'success', message: `Customer ${editingCustomer.displayName} updated.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update customer profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateOrderForCustomer = (customer: UserProfile) => {
    const bundleConfig = getProductBundlePricing(product);
    setEditingOrderId(null);
    setOrderDraft({
      ...EMPTY_ORDER_DRAFT,
      orderNumber: `BLM-${Math.floor(1000 + Math.random() * 9000)}`,
      customerUid: customer.uid,
      customerName: customer.displayName,
      customerEmail: customer.email,
      customerPhone: customer.phone || '',
      shippingAddress: customer.shippingAddress || '',
      shippingCity: customer.city || '',
      shippingState: customer.state || '',
      shippingPostalCode: customer.postalCode || '',
      shippingCountry: customer.country || 'United States',
      productSku: product.sku,
      productTitle: product.name,
      unitPrice: Number((bundleConfig.soloPriceCents / 100).toFixed(2)),
      sellingTotal: Number((bundleConfig.soloPriceCents / 100).toFixed(2)),
    });
    setActiveTab('orders');
    setShowOrderForm(true);
  };

  const handleExportWaitlistCsv = () => {
    downloadCsv(
      `bloomora-waitlist-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Email', 'Occasion Interest', 'Source', 'Status', 'Registered Date'],
      filteredWaitlist.map((w) => [
        w.email,
        w.occasionInterest || '',
        w.source,
        w.status,
        formatTimestamp(w.createdAt),
      ])
    );
  };

  const handleExportOrdersCsv = () => {
    downloadCsv(
      `bloomora-cj-manual-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Order Number',
        'Product SKU',
        'Quantity',
        'Customer Name',
        'Customer Email',
        'Phone',
        'Address',
        'City',
        'State',
        'Postal Code',
        'Country',
        'Selling Total USD',
        'Supplier Cost USD',
        'Shipping Charge USD',
        'CJ Order ID',
        'Carrier',
        'Tracking Number',
        'Order Status',
        'Payment Status',
        'Notes',
      ],
      filteredOrders.map((o) => [
        o.orderNumber,
        o.productSku,
        o.quantity,
        o.customerName,
        o.customerEmail,
        o.customerPhone || '',
        o.shippingAddress,
        o.shippingCity,
        o.shippingState,
        o.shippingPostalCode,
        o.shippingCountry,
        o.sellingTotal.toFixed(2),
        o.supplierCost.toFixed(2),
        o.shippingCharge.toFixed(2),
        o.cjOrderId || '',
        o.shippingCarrier || '',
        o.trackingNumber || '',
        o.orderStatus,
        o.paymentStatus,
        o.adminNotes || '',
      ])
    );
  };

  return (
    <>
      <PageMeta
        title="Admin Dashboard | Bloomora"
        description="Protected Bloomora store administration, waitlist, catalog, and manual CJdropshipping order management."
      />

      <div className="bg-[#080611] min-h-screen py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#C9BDD9]/12 pb-6">
            <div className="space-y-2">
              <BloomoraLogo size="sm" />
              <p className="text-xs text-[#E8C6F5]">
                Verified Administrator · {user.email}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Admin Console
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isDefaultFallback && (
                <button
                  type="button"
                  onClick={() => void handleInitDefaults()}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9671C7] hover:bg-[#825cb8] text-white text-xs font-medium cursor-pointer"
                >
                  <Database className="w-4 h-4" aria-hidden="true" />
                  <span>Initialize Catalog in Firestore</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void loadAdminRecords()}
                disabled={dataLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#100B21] border border-[#C9BDD9]/20 hover:border-[#C9BDD9]/45 text-white text-xs font-medium cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
                <span>Refresh Data</span>
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#100B21] border border-[#C9BDD9]/12">
            {(
              [
                ['overview', 'Overview'],
                ['product', 'Product & Campaigns'],
                ['customers', `Customers (${customers.length})`],
                ['waitlist', `Waitlist (${waitlist.length})`],
                ['orders', `Manual CJ Orders (${orders.length})`],
                ['calculator', 'Profit Calculator'],
                ['settings', 'Store Settings'],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => {
                  setActiveTab(tabId);
                  setFeedback(null);
                }}
                className={`px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tabId
                    ? 'bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white'
                    : 'text-[#C9BDD9] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 p-4 rounded-xl border text-xs ${
                feedback.type === 'success'
                  ? 'bg-[#100B21] border-[#9671C7]/45 text-[#E8C6F5]'
                  : 'bg-[#100B21] border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#9671C7] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  ['Registered Customers', String(metrics.customersTotal)],
                  ['Total Waitlist Registrations', String(metrics.waitlistTotal)],
                  ['Total Orders', String(metrics.ordersTotal)],
                  ['Recorded Revenue', formatUSD(metrics.revenue)],
                  ['Recorded Supplier & Shipping Cost', formatUSD(metrics.supplierExpenses)],
                  ['Gross Contribution (Before Fees)', formatUSD(metrics.contribution)],
                  [
                    'Est. Net After Fees (2.9%+$0.30) & 3% Reserve',
                    formatUSD(metrics.netContributionAfterFees),
                  ],
                  ['Pending / Processing Orders', String(metrics.pendingCount)],
                  ['Shipped / Delivered Orders', `${metrics.shippedCount} / ${metrics.deliveredCount}`],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="p-6 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-2"
                  >
                    <p className="text-xs text-[#C9BDD9]">{label}</p>
                    <p className="text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="p-6 rounded-2xl bg-[#100B21]/80 border border-[#C9BDD9]/12 space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">
                  Pre-Launch & Manual CJdropshipping Mode Active
                </h2>
                <p className="text-sm text-[#C9BDD9] leading-relaxed">
                  All KPI totals above are calculated live from your Cloud Firestore{' '}
                  <span className="font-mono-tabular text-white">users</span>,{' '}
                  <span className="font-mono-tabular text-white">waitlist</span>, and{' '}
                  <span className="font-mono-tabular text-white">orders</span> collections. Orders
                  must be submitted manually through CJdropshipping and tracked inside the Manual CJ
                  Orders tab. Use the{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('calculator')}
                    className="text-[#E8C6F5] underline cursor-pointer"
                  >
                    Profit Calculator
                  </button>{' '}
                  tab to model custom supplier costs, shipping, payment fees, and refund reserves.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCT & CAMPAIGNS */}
          {activeTab === 'product' && (
            <form
              onSubmit={handleSaveProduct}
              className="p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#C9BDD9]/10 pb-4">
                <h2 className="font-display text-2xl font-semibold text-white">
                  Product & Seasonal Campaigns
                </h2>
                <span className="text-xs font-mono-tabular text-[#C9BDD9]">
                  Document: products/{productDraft.id}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Product Name</label>
                  <input
                    type="text"
                    required
                    value={productDraft.name}
                    onChange={(e) => setProductDraft({ ...productDraft, name: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Subtitle</label>
                  <input
                    type="text"
                    required
                    value={productDraft.subtitle}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, subtitle: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Supplier SKU (Internal Only)</label>
                  <input
                    type="text"
                    required
                    value={productDraft.sku}
                    onChange={(e) => setProductDraft({ ...productDraft, sku: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm font-mono-tabular"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Currency</label>
                  <input
                    type="text"
                    readOnly
                    value="USD (Stored as Integer Cents)"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611]/70 border border-[#C9BDD9]/15 text-[#C9BDD9] text-sm cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Bundle Pricing Editor (Integer Cents) */}
              {(() => {
                const draftSoloCents = dollarsToCents(Number(soloPriceInput) || 0);
                const draftDuoCents = dollarsToCents(Number(duoPriceInput) || 0);
                const draftTrioCents = dollarsToCents(Number(trioPriceInput) || 0);
                const duoRegular = draftSoloCents * 2;
                const trioRegular = draftSoloCents * 3;
                const duoSavings = Math.max(0, duoRegular - draftDuoCents);
                const trioSavings = Math.max(0, trioRegular - draftTrioCents);

                return (
                  <div className="p-5 rounded-xl bg-[#080611]/85 border border-[#9671C7]/30 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          Bundle Launch Pricing (USD)
                        </h3>
                        <p className="text-xs text-[#C9BDD9]/80">
                          Synced live to Homepage, Product Page, and Cart. Saved as integer cents to
                          prevent rounding errors.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-2">
                        <div className="flex items-center justify-between">
                          <label htmlFor="admin-solo-price" className="text-xs font-medium text-white">
                            Solo Glow (1 Unit)
                          </label>
                          <span className="text-[11px] font-mono-tabular text-[#C9BDD9]/75">
                            {draftSoloCents}¢
                          </span>
                        </div>
                        <input
                          id="admin-solo-price"
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={soloPriceInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSoloPriceInput(val);
                            const cents = dollarsToCents(Number(val) || 0);
                            setProductDraft((prev) => ({
                              ...prev,
                              soloPriceCents: cents,
                              price: Number((cents / 100).toFixed(2)),
                            }));
                          }}
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                        />
                        <p className="text-xs text-[#C9BDD9]/75">Base unit price</p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#100B21] border border-[#9671C7]/35 space-y-2">
                        <div className="flex items-center justify-between">
                          <label htmlFor="admin-duo-price" className="text-xs font-medium text-white">
                            Duo Glow (2 Units)
                          </label>
                          <span className="text-[11px] font-mono-tabular text-[#C9BDD9]/75">
                            {draftDuoCents}¢
                          </span>
                        </div>
                        <input
                          id="admin-duo-price"
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={duoPriceInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDuoPriceInput(val);
                            const cents = dollarsToCents(Number(val) || 0);
                            setProductDraft((prev) => ({
                              ...prev,
                              duoPriceCents: cents,
                            }));
                          }}
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                        />
                        <p className="text-xs text-[#E8C6F5] tabular-nums">
                          Regular {formatCentsUSD(duoRegular)} · Savings {formatCentsUSD(duoSavings)}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#100B21] border border-[#4169E1]/35 space-y-2">
                        <div className="flex items-center justify-between">
                          <label htmlFor="admin-trio-price" className="text-xs font-medium text-white">
                            Galaxy Trio (3 Units)
                          </label>
                          <span className="text-[11px] font-mono-tabular text-[#C9BDD9]/75">
                            {draftTrioCents}¢
                          </span>
                        </div>
                        <input
                          id="admin-trio-price"
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={trioPriceInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTrioPriceInput(val);
                            const cents = dollarsToCents(Number(val) || 0);
                            setProductDraft((prev) => ({
                              ...prev,
                              trioPriceCents: cents,
                            }));
                          }}
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                        />
                        <p className="text-xs text-[#93B4FF] tabular-nums">
                          Regular {formatCentsUSD(trioRegular)} · Savings{' '}
                          {formatCentsUSD(trioSavings)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productDraft.preLaunch}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, preLaunch: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#9671C7]"
                  />
                  <span>Pre-Launch Status</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productDraft.available}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, available: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#9671C7]"
                  />
                  <span>Product Marked Available for Order</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#C9BDD9]">Short Description</label>
                <textarea
                  rows={2}
                  required
                  value={productDraft.shortDescription}
                  onChange={(e) =>
                    setProductDraft({ ...productDraft, shortDescription: e.target.value })
                  }
                  className="w-full p-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#C9BDD9]">Full Product Description</label>
                <textarea
                  rows={4}
                  required
                  value={productDraft.fullDescription}
                  onChange={(e) =>
                    setProductDraft({ ...productDraft, fullDescription: e.target.value })
                  }
                  className="w-full p-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm"
                />
              </div>

              {/* Product Images & Video */}
              <div className="space-y-3 pt-2 border-t border-[#C9BDD9]/10">
                <h3 className="text-sm font-semibold text-white">Product Photographs & Video</h3>
                <div className="space-y-2">
                  {productDraft.images.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={url}
                        onChange={(e) => {
                          const next = [...productDraft.images];
                          next[idx] = e.target.value;
                          setProductDraft({ ...productDraft, images: next });
                        }}
                        className="flex-1 h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white font-mono-tabular"
                      />
                      {productDraft.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setProductDraft({
                              ...productDraft,
                              images: productDraft.images.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label="Remove image URL"
                          className="p-2 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Add verified image URL (https://... or /src/assets/images/...)"
                    className="flex-1 h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newImageUrl.trim()) return;
                      setProductDraft({
                        ...productDraft,
                        images: [...productDraft.images, newImageUrl.trim()].slice(0, 10),
                      });
                      setNewImageUrl('');
                    }}
                    className="px-4 h-10 rounded-lg border border-[#C9BDD9]/25 text-xs text-white hover:border-[#9671C7] cursor-pointer"
                  >
                    Add Image
                  </button>
                </div>

                <div className="space-y-1.5 pt-2">
                  <label className="block text-xs text-[#C9BDD9]">
                    Demonstration Video URL (MP4/WebM HTTPS URL, optional)
                  </label>
                  <input
                    type="url"
                    value={productDraft.videoUrl}
                    onChange={(e) => setProductDraft({ ...productDraft, videoUrl: e.target.value })}
                    placeholder="https://example.com/galaxyglow-demo.mp4"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
              </div>

              {/* Specifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#C9BDD9]/10">
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Power Source</label>
                  <input
                    type="text"
                    value={productDraft.powerSource}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, powerSource: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Dimensions</label>
                  <input
                    type="text"
                    value={productDraft.dimensions}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, dimensions: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Weight</label>
                  <input
                    type="text"
                    value={productDraft.weight}
                    onChange={(e) => setProductDraft({ ...productDraft, weight: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Cable Length</label>
                  <input
                    type="text"
                    value={productDraft.cableLength}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, cableLength: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
              </div>

              {/* Editable Seasonal Campaigns */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#C9BDD9]/10">
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Christmas Campaign Copy</label>
                  <textarea
                    rows={3}
                    value={productDraft.christmasCampaign}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, christmasCampaign: e.target.value })
                    }
                    className="w-full p-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">New Year 2027 Campaign Copy</label>
                  <textarea
                    rows={3}
                    value={productDraft.newYearCampaign}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, newYearCampaign: e.target.value })
                    }
                    className="w-full p-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Valentine's Day Campaign Copy</label>
                  <textarea
                    rows={3}
                    value={productDraft.valentinesCampaign}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, valentinesCampaign: e.target.value })
                    }
                    className="w-full p-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-sm font-medium cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Product & Campaigns'}
              </button>
            </form>
          )}

          {/* TAB 2B: CUSTOMER MANAGEMENT */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-white">
                      Registered Customers
                    </h2>
                    <p className="text-xs text-[#C9BDD9] mt-1">
                      Customer accounts stored in <span className="font-mono-tabular">users/</span>.
                      Inspect shipping preferences, update details, or launch a linked manual order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCustomersCsv}
                    disabled={filteredCustomers.length === 0}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/25 hover:border-[#9671C7] disabled:opacity-50 text-xs font-medium text-white cursor-pointer self-start"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Export CSV ({filteredCustomers.length})</span>
                  </button>
                </div>

                <div>
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search customer name, email, city, state, or Auth UID..."
                    className="w-full h-11 px-4 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                  />
                </div>

                {filteredCustomers.length === 0 ? (
                  <p className="text-sm text-[#C9BDD9] py-8 text-center">
                    No registered customer profiles match your search.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#C9BDD9]/12 text-xs text-[#C9BDD9]">
                          <th className="py-3 pr-4">Customer</th>
                          <th className="py-3 pr-4">Location</th>
                          <th className="py-3 pr-4">Phone</th>
                          <th className="py-3 pr-4">Orders</th>
                          <th className="py-3 pr-4">Joined</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#C9BDD9]/10">
                        {filteredCustomers.map((customer) => {
                          const linkedOrdersCount = orders.filter(
                            (o) =>
                              o.customerUid === customer.uid ||
                              o.customerEmail.toLowerCase() === customer.email.toLowerCase()
                          ).length;
                          const locationLabel = [customer.city, customer.state, customer.country]
                            .filter(Boolean)
                            .join(', ');

                          return (
                            <tr key={customer.uid}>
                              <td className="py-3.5 pr-4">
                                <p className="text-white font-medium">{customer.displayName}</p>
                                <p className="text-xs text-[#C9BDD9]">{customer.email}</p>
                                <p className="text-[11px] font-mono-tabular text-[#C9BDD9]/60">
                                  {customer.uid}
                                </p>
                              </td>
                              <td className="py-3.5 pr-4 text-[#C9BDD9]">
                                {locationLabel || 'No address saved'}
                              </td>
                              <td className="py-3.5 pr-4 text-[#C9BDD9] font-mono-tabular text-xs">
                                {customer.phone || '—'}
                              </td>
                              <td className="py-3.5 pr-4 text-white tabular-nums">
                                {linkedOrdersCount}
                              </td>
                              <td className="py-3.5 pr-4 text-[#C9BDD9] text-xs tabular-nums">
                                {formatTimestamp(customer.createdAt)}
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap space-x-1">
                                <button
                                  type="button"
                                  onClick={() => handleCreateOrderForCustomer(customer)}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#9671C7]/35 text-xs text-[#E8C6F5] hover:text-white hover:border-[#9671C7] cursor-pointer"
                                >
                                  + Order
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCustomer(customer)}
                                  aria-label={`Edit ${customer.displayName}`}
                                  className="p-2 rounded-lg text-[#E8C6F5] hover:bg-[#080611] cursor-pointer align-middle"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {editingCustomer && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Edit Customer Profile"
                  className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
                >
                  <form
                    onSubmit={handleSaveCustomerEdit}
                    className="max-w-xl w-full my-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/20 p-6 sm:p-8 space-y-4 max-h-[90vh] overflow-y-auto"
                  >
                    <div className="flex items-center justify-between border-b border-[#C9BDD9]/12 pb-3">
                      <h3 className="font-display text-2xl font-semibold text-white">
                        Customer Profile
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(null)}
                        className="text-xs text-[#C9BDD9] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <p className="text-xs font-mono-tabular text-[#C9BDD9]/75 break-all">
                      UID: {editingCustomer.uid}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Full Name</label>
                        <input
                          type="text"
                          required
                          value={editingCustomer.displayName}
                          onChange={(e) =>
                            setEditingCustomer({ ...editingCustomer, displayName: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Email</label>
                        <input
                          type="email"
                          required
                          value={editingCustomer.email}
                          onChange={(e) =>
                            setEditingCustomer({ ...editingCustomer, email: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Phone</label>
                        <input
                          type="text"
                          value={editingCustomer.phone || ''}
                          onChange={(e) =>
                            setEditingCustomer({ ...editingCustomer, phone: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Street Address</label>
                        <input
                          type="text"
                          value={editingCustomer.shippingAddress || ''}
                          onChange={(e) =>
                            setEditingCustomer({
                              ...editingCustomer,
                              shippingAddress: e.target.value,
                            })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">City</label>
                        <input
                          type="text"
                          value={editingCustomer.city || ''}
                          onChange={(e) =>
                            setEditingCustomer({ ...editingCustomer, city: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">State</label>
                        <input
                          type="text"
                          value={editingCustomer.state || ''}
                          onChange={(e) =>
                            setEditingCustomer({ ...editingCustomer, state: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Postal Code</label>
                        <input
                          type="text"
                          value={editingCustomer.postalCode || ''}
                          onChange={(e) =>
                            setEditingCustomer({ ...editingCustomer, postalCode: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Country</label>
                        <input
                          type="text"
                          value={editingCustomer.country || 'United States'}
                          onChange={(e) =>
                            setEditingCustomer({ ...editingCustomer, country: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(null)}
                        className="px-4 py-2.5 rounded-xl border border-[#C9BDD9]/25 text-xs text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-xs font-medium cursor-pointer"
                      >
                        {saving ? 'Saving...' : 'Save Customer'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WAITLIST */}
          {activeTab === 'waitlist' && (
            <div className="p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-white">
                  Waitlist Registrations
                </h2>
                <button
                  type="button"
                  onClick={handleExportWaitlistCsv}
                  disabled={filteredWaitlist.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/25 hover:border-[#9671C7] disabled:opacity-50 text-xs font-medium text-white cursor-pointer self-start"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export CSV ({filteredWaitlist.length})</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={waitlistSearch}
                  onChange={(e) => setWaitlistSearch(e.target.value)}
                  placeholder="Search email or occasion..."
                  className="sm:col-span-8 h-11 px-4 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                />
                <select
                  value={waitlistFilter}
                  onChange={(e) =>
                    setWaitlistFilter(e.target.value as 'all' | 'subscribed' | 'notified')
                  }
                  className="sm:col-span-4 h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="subscribed">Subscribed</option>
                  <option value="notified">Notified</option>
                </select>
              </div>

              {filteredWaitlist.length === 0 ? (
                <p className="text-sm text-[#C9BDD9] py-8 text-center">
                  No waitlist registrations match your filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#C9BDD9]/12 text-xs text-[#C9BDD9]">
                        <th className="py-3 pr-4">Email</th>
                        <th className="py-3 pr-4">Occasion</th>
                        <th className="py-3 pr-4">Source</th>
                        <th className="py-3 pr-4">Registered</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C9BDD9]/10">
                      {filteredWaitlist.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-3.5 pr-4 text-white">{entry.email}</td>
                          <td className="py-3.5 pr-4 text-[#C9BDD9]">
                            {entry.occasionInterest || 'General'}
                          </td>
                          <td className="py-3.5 pr-4 text-[#C9BDD9] font-mono-tabular text-xs">
                            {entry.source}
                          </td>
                          <td className="py-3.5 pr-4 text-[#C9BDD9] text-xs tabular-nums">
                            {formatTimestamp(entry.createdAt)}
                          </td>
                          <td className="py-3.5 pr-4">
                            <select
                              value={entry.status}
                              onChange={async (e) => {
                                const next = e.target.value as 'subscribed' | 'notified';
                                await updateWaitlistStatusAdmin(entry.id, next);
                                setWaitlist((prev) =>
                                  prev.map((w) => (w.id === entry.id ? { ...w, status: next } : w))
                                );
                              }}
                              className="h-8 px-2.5 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                            >
                              <option value="subscribed">subscribed</option>
                              <option value="notified">notified</option>
                            </select>
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteWaitlistEntryAdmin(entry.id);
                                setWaitlist((prev) => prev.filter((w) => w.id !== entry.id));
                              }}
                              aria-label={`Remove ${entry.email}`}
                              className="p-2 rounded-lg text-rose-300 hover:bg-[#080611] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MANUAL CJ ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-[#100B21] border border-[#9671C7]/35 text-xs text-[#E8C6F5] leading-relaxed">
                Manual Fulfillment Notice: Automated CJdropshipping order submission is intentionally
                disabled. Record customer orders here, export CSV for manual entry inside CJdropshipping,
                and update CJ Order IDs and tracking numbers once fulfilled.
              </div>

              <div className="p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Manual CJdropshipping Orders
                  </h2>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleExportOrdersCsv}
                      disabled={filteredOrders.length === 0}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/25 hover:border-[#9671C7] disabled:opacity-50 text-xs font-medium text-white cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Export for CJ Fulfillment</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenNewOrder}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-xs font-medium cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Record Manual Order</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search Order ID, customer, email, or CJ Order ID..."
                    className="sm:col-span-8 h-11 px-4 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                  />
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                    className="sm:col-span-4 h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                  >
                    <option value="all">All Order Statuses</option>
                    {ORDER_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredOrders.length === 0 ? (
                  <p className="text-sm text-[#C9BDD9] py-8 text-center">
                    No manual orders recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#C9BDD9]/12 text-xs text-[#C9BDD9]">
                          <th className="py-3 pr-4">Order ID</th>
                          <th className="py-3 pr-4">Customer</th>
                          <th className="py-3 pr-4">SKU × Qty</th>
                          <th className="py-3 pr-4">Selling / Cost</th>
                          <th className="py-3 pr-4">CJ ID / Tracking</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#C9BDD9]/10">
                        {filteredOrders.map((order) => (
                          <tr key={order.id}>
                            <td className="py-3.5 pr-4 font-mono-tabular text-white">
                              {order.orderNumber}
                            </td>
                            <td className="py-3.5 pr-4">
                              <p className="text-white">{order.customerName}</p>
                              <p className="text-xs text-[#C9BDD9]">{order.customerEmail}</p>
                            </td>
                            <td className="py-3.5 pr-4 font-mono-tabular text-[#C9BDD9]">
                              {order.productSku} × {order.quantity}
                            </td>
                            <td className="py-3.5 pr-4 tabular-nums">
                              <p className="text-white">{formatUSD(order.sellingTotal)}</p>
                              <p className="text-xs text-[#C9BDD9]">
                                Cost {formatUSD(order.supplierCost + order.shippingCharge)} · Gross{' '}
                                {formatUSD(
                                  order.sellingTotal - (order.supplierCost + order.shippingCharge)
                                )}
                              </p>
                            </td>
                            <td className="py-3.5 pr-4 font-mono-tabular text-xs text-[#C9BDD9]">
                              <p>{order.cjOrderId || 'No CJ ID'}</p>
                              <p>{order.trackingNumber || 'No Tracking'}</p>
                            </td>
                            <td className="py-3.5 pr-4 text-xs">
                              <p className="text-[#E8C6F5]">{order.orderStatus}</p>
                              <p className="text-[#C9BDD9]">{order.paymentStatus}</p>
                            </td>
                            <td className="py-3.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleOpenEditOrder(order)}
                                aria-label={`Edit ${order.orderNumber}`}
                                className="p-2 rounded-lg text-[#E8C6F5] hover:bg-[#080611] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteOrder(order)}
                                aria-label={`Delete ${order.orderNumber}`}
                                className="p-2 rounded-lg text-rose-300 hover:bg-[#080611] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Order Modal */}
              {showOrderForm && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Manual CJ Order Editor"
                  className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
                >
                  <form
                    onSubmit={handleSaveOrder}
                    className="max-w-3xl w-full my-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/20 p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
                  >
                    <div className="flex items-center justify-between border-b border-[#C9BDD9]/12 pb-3">
                      <h3 className="font-display text-2xl font-semibold text-white">
                        {editingOrderId ? 'Edit Manual Order' : 'Record New Manual Order'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowOrderForm(false)}
                        className="text-xs text-[#C9BDD9] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Customer Order ID</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.orderNumber}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, orderNumber: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white font-mono-tabular"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Product SKU</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.productSku}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, productSku: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white font-mono-tabular"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Quantity</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          required
                          value={orderDraft.quantity}
                          onChange={(e) => {
                            const qty = Math.max(1, Number(e.target.value));
                            const optimal = calculateOptimalBundlePricing(
                              qty,
                              getProductBundlePricing(product)
                            );
                            setOrderDraft({
                              ...orderDraft,
                              quantity: qty,
                              sellingTotal: Number((optimal.finalTotalCents / 100).toFixed(2)),
                            });
                          }}
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Customer Name</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.customerName}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, customerName: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Customer Email</label>
                        <input
                          type="email"
                          required
                          value={orderDraft.customerEmail}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, customerEmail: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Customer Auth UID (optional)</label>
                        <input
                          type="text"
                          value={orderDraft.customerUid}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, customerUid: e.target.value })
                          }
                          placeholder="Links order to customer account"
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white font-mono-tabular"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Shipping Street Address</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.shippingAddress}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, shippingAddress: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Customer Phone (optional)</label>
                        <input
                          type="text"
                          value={orderDraft.customerPhone}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, customerPhone: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">City</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.shippingCity}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, shippingCity: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">State</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.shippingState}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, shippingState: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Postal Code</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.shippingPostalCode}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, shippingPostalCode: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Country</label>
                        <input
                          type="text"
                          required
                          value={orderDraft.shippingCountry}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, shippingCountry: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Selling Price (Total $)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={orderDraft.sellingTotal}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, sellingTotal: Number(e.target.value) })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Actual Supplier Cost ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={orderDraft.supplierCost}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, supplierCost: Number(e.target.value) })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Shipping Charge ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={orderDraft.shippingCharge}
                          onChange={(e) =>
                            setOrderDraft({
                              ...orderDraft,
                              shippingCharge: Number(e.target.value),
                            })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Unit Price ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={orderDraft.unitPrice}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, unitPrice: Number(e.target.value) })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">CJdropshipping Order ID</label>
                        <input
                          type="text"
                          value={orderDraft.cjOrderId}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, cjOrderId: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white font-mono-tabular"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Shipping Carrier</label>
                        <input
                          type="text"
                          value={orderDraft.shippingCarrier}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, shippingCarrier: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Tracking Number</label>
                        <input
                          type="text"
                          value={orderDraft.trackingNumber}
                          onChange={(e) =>
                            setOrderDraft({ ...orderDraft, trackingNumber: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white font-mono-tabular"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Order Status</label>
                        <select
                          value={orderDraft.orderStatus}
                          onChange={(e) =>
                            setOrderDraft({
                              ...orderDraft,
                              orderStatus: e.target.value as OrderStatus,
                            })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        >
                          {ORDER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#C9BDD9]">Payment Status</label>
                        <select
                          value={orderDraft.paymentStatus}
                          onChange={(e) =>
                            setOrderDraft({
                              ...orderDraft,
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                        >
                          {PAYMENT_STATUS_OPTIONS.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-[#C9BDD9]">Administrative Notes</label>
                      <textarea
                        rows={2}
                        value={orderDraft.adminNotes}
                        onChange={(e) =>
                          setOrderDraft({ ...orderDraft, adminNotes: e.target.value })
                        }
                        className="w-full p-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowOrderForm(false)}
                        className="px-4 py-2.5 rounded-xl border border-[#C9BDD9]/25 text-xs text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-xs font-medium cursor-pointer"
                      >
                        {saving ? 'Saving...' : 'Save Order'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: PROFIT CALCULATOR */}
          {activeTab === 'calculator' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-[#100B21] border border-[#9671C7]/35 text-xs text-[#E8C6F5] leading-relaxed">
                Admin Profit Calculator (Integer-Cent Precision): Enter your verified CJdropshipping
                unit quote and shipping charge to estimate contribution after product cost,
                shipping, payment processing fees, packaging, and refund reserves. No supplier
                costs are guessed or pre-filled automatically.
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-6">
                  <div className="flex items-center gap-2.5 border-b border-[#C9BDD9]/10 pb-4">
                    <Calculator className="w-5 h-5 text-[#9671C7]" aria-hidden="true" />
                    <h2 className="font-display text-2xl font-semibold text-white">
                      Cost & Fee Assumptions
                    </h2>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs text-[#C9BDD9]">Order Bundle Scenario</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          ['solo', 'Solo Glow (1×)'],
                          ['duo', 'Duo Glow (2×)'],
                          ['trio', 'Galaxy Trio (3×)'],
                          ['custom', 'Custom Qty'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setCalcScenario(id)}
                          className={`px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                            calcScenario === id
                              ? 'bg-gradient-to-r from-[#9671C7]/30 to-[#4169E1]/30 border-[#9671C7] text-white'
                              : 'bg-[#080611] border-[#C9BDD9]/15 text-[#C9BDD9] hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {calcScenario === 'custom' && (
                    <div className="space-y-1.5">
                      <label htmlFor="calc-custom-qty" className="block text-xs text-[#C9BDD9]">
                        Custom Unit Quantity (auto-applies optimal bundle mix)
                      </label>
                      <input
                        id="calc-custom-qty"
                        type="number"
                        min={1}
                        max={100}
                        value={calcCustomQty}
                        onChange={(e) => setCalcCustomQty(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="calc-unit-cost" className="block text-xs text-[#C9BDD9]">
                        Supplier Unit Cost ($)
                      </label>
                      <input
                        id="calc-unit-cost"
                        type="number"
                        step="0.01"
                        min="0"
                        value={calcUnitProductCost}
                        onChange={(e) => setCalcUnitProductCost(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="calc-shipping" className="block text-xs text-[#C9BDD9]">
                        Shipping Charge per Order ($)
                      </label>
                      <input
                        id="calc-shipping"
                        type="number"
                        step="0.01"
                        min="0"
                        value={calcShippingCost}
                        onChange={(e) => setCalcShippingCost(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="calc-fee-pct" className="block text-xs text-[#C9BDD9]">
                        Payment Fee Rate (%)
                      </label>
                      <input
                        id="calc-fee-pct"
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={calcPaymentFeePct}
                        onChange={(e) => setCalcPaymentFeePct(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="calc-fee-fixed" className="block text-xs text-[#C9BDD9]">
                        Payment Fixed Fee ($)
                      </label>
                      <input
                        id="calc-fee-fixed"
                        type="number"
                        step="0.01"
                        min="0"
                        value={calcPaymentFixedFee}
                        onChange={(e) => setCalcPaymentFixedFee(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="calc-reserve-pct" className="block text-xs text-[#C9BDD9]">
                        Refund Reserve (%)
                      </label>
                      <input
                        id="calc-reserve-pct"
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={calcRefundReservePct}
                        onChange={(e) => setCalcRefundReservePct(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="calc-packaging" className="block text-xs text-[#C9BDD9]">
                        Packaging / Other Cost ($)
                      </label>
                      <input
                        id="calc-packaging"
                        type="number"
                        step="0.01"
                        min="0"
                        value={calcPackagingCost}
                        onChange={(e) => setCalcPackagingCost(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[#C9BDD9]/10 pb-3">
                      <h3 className="font-display text-xl font-semibold text-white">
                        Estimated Breakdown
                      </h3>
                      <span className="text-xs text-[#E8C6F5]">
                        {calculatorAnalysis.optimal.activeTierLabel}
                      </span>
                    </div>

                    <dl className="space-y-2.5 text-sm">
                      <div className="flex justify-between text-white">
                        <dt>
                          Customer Order Revenue ({calculatorAnalysis.activeQty}{' '}
                          {calculatorAnalysis.activeQty === 1 ? 'unit' : 'units'})
                        </dt>
                        <dd className="tabular-nums font-medium">
                          {formatCentsUSD(calculatorAnalysis.activeResult.revenueCents)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[#C9BDD9]">
                        <dt>Supplier Product Cost</dt>
                        <dd className="tabular-nums">
                          -{formatCentsUSD(calculatorAnalysis.activeResult.productCostCents)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[#C9BDD9]">
                        <dt>Shipping Charge</dt>
                        <dd className="tabular-nums">
                          -{formatCentsUSD(calculatorAnalysis.activeResult.shippingCostCents)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[#C9BDD9]">
                        <dt>Payment Processing Fee</dt>
                        <dd className="tabular-nums">
                          -{formatCentsUSD(calculatorAnalysis.activeResult.paymentFeeCents)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[#C9BDD9]">
                        <dt>Refund Reserve ({calcRefundReservePct || '0'}%)</dt>
                        <dd className="tabular-nums">
                          -{formatCentsUSD(calculatorAnalysis.activeResult.refundReserveCents)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[#C9BDD9]">
                        <dt>Packaging / Misc</dt>
                        <dd className="tabular-nums">
                          -{formatCentsUSD(calculatorAnalysis.activeResult.packagingCostCents)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="pt-4 border-t border-[#C9BDD9]/12 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-medium text-white">
                        Est. Net Contribution
                      </span>
                      <span
                        className={`text-2xl font-semibold tabular-nums ${
                          calculatorAnalysis.activeResult.netContributionCents >= 0
                            ? 'text-[#E8C6F5]'
                            : 'text-rose-300'
                        }`}
                      >
                        {formatCentsUSD(calculatorAnalysis.activeResult.netContributionCents)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#C9BDD9]">
                      <span>Estimated Net Margin</span>
                      <span className="font-mono-tabular text-white">
                        {calculatorAnalysis.activeResult.marginPercent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bundle Tier Comparison Table */}
              <div className="p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-4">
                <h3 className="font-display text-xl font-semibold text-white">
                  Bundle Tier Contribution Comparison
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#C9BDD9]/12 text-xs text-[#C9BDD9]">
                        <th className="py-3 pr-4">Bundle Tier</th>
                        <th className="py-3 pr-4">Units</th>
                        <th className="py-3 pr-4">Planned Price</th>
                        <th className="py-3 pr-4">Product + Shipping</th>
                        <th className="py-3 pr-4">Fees + Reserve</th>
                        <th className="py-3 pr-4">Net Contribution</th>
                        <th className="py-3 text-right">Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C9BDD9]/10">
                      {calculatorAnalysis.tierComparison.map((row) => (
                        <tr key={row.tierId}>
                          <td className="py-3.5 pr-4 text-white font-medium">{row.name}</td>
                          <td className="py-3.5 pr-4 text-[#C9BDD9] tabular-nums">
                            {row.quantity}
                          </td>
                          <td className="py-3.5 pr-4 text-white tabular-nums">
                            {formatCentsUSD(row.result.revenueCents)}
                          </td>
                          <td className="py-3.5 pr-4 text-[#C9BDD9] tabular-nums">
                            {formatCentsUSD(
                              row.result.productCostCents + row.result.shippingCostCents
                            )}
                          </td>
                          <td className="py-3.5 pr-4 text-[#C9BDD9] tabular-nums">
                            {formatCentsUSD(
                              row.result.paymentFeeCents +
                                row.result.refundReserveCents +
                                row.result.packagingCostCents
                            )}
                          </td>
                          <td
                            className={`py-3.5 pr-4 font-semibold tabular-nums ${
                              row.result.netContributionCents >= 0
                                ? 'text-[#E8C6F5]'
                                : 'text-rose-300'
                            }`}
                          >
                            {formatCentsUSD(row.result.netContributionCents)}
                          </td>
                          <td className="py-3.5 text-right font-mono-tabular text-white">
                            {row.result.marginPercent.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: STORE SETTINGS */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-6"
            >
              <h2 className="font-display text-2xl font-semibold text-white border-b border-[#C9BDD9]/10 pb-4">
                Store Settings
              </h2>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.preLaunchMode}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, preLaunchMode: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#9671C7]"
                  />
                  <span>Pre-Launch Mode Enabled</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.productAvailable}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, productAvailable: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#9671C7]"
                  />
                  <span>Product Available Flag</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm text-[#C9BDD9] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.checkoutEnabled}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, checkoutEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#9671C7]"
                  />
                  <span>Checkout Readiness Flag (gateway stays disabled until integrated)</span>
                </label>
              </div>

              <div className="p-5 rounded-xl bg-[#080611]/85 border border-[#9671C7]/25 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Bundle Launch Pricing (USD)
                  </h3>
                  <p className="text-xs text-[#C9BDD9]/80">
                    Stored as exact integer cents on products/{productDraft.id} and synced across
                    the Homepage, Product Page, and Shopping Cart.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="settings-solo-price" className="block text-xs text-[#C9BDD9]">
                      Solo Glow (1 Unit)
                    </label>
                    <input
                      id="settings-solo-price"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={soloPriceInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSoloPriceInput(val);
                        const cents = dollarsToCents(Number(val) || 0);
                        setProductDraft((prev) => ({
                          ...prev,
                          soloPriceCents: cents,
                          price: Number((cents / 100).toFixed(2)),
                        }));
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-[#100B21] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="settings-duo-price" className="block text-xs text-[#C9BDD9]">
                      Duo Glow (2 Units)
                    </label>
                    <input
                      id="settings-duo-price"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={duoPriceInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDuoPriceInput(val);
                        const cents = dollarsToCents(Number(val) || 0);
                        setProductDraft((prev) => ({
                          ...prev,
                          duoPriceCents: cents,
                        }));
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-[#100B21] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="settings-trio-price" className="block text-xs text-[#C9BDD9]">
                      Galaxy Trio (3 Units)
                    </label>
                    <input
                      id="settings-trio-price"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={trioPriceInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTrioPriceInput(val);
                        const cents = dollarsToCents(Number(val) || 0);
                        setProductDraft((prev) => ({
                          ...prev,
                          trioPriceCents: cents,
                        }));
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-[#100B21] border border-[#C9BDD9]/20 text-white text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Announcement Bar Copy</label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.announcementText}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Seasonal Section Headline</label>
                  <input
                    type="text"
                    value={settingsDraft.seasonalHeadline}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, seasonalHeadline: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Support Contact Email</label>
                  <input
                    type="email"
                    required
                    value={settingsDraft.contactEmail}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Currency</label>
                  <input
                    type="text"
                    readOnly
                    value={settingsDraft.currency}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-[#C9BDD9] font-mono-tabular"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#C9BDD9]">Shipping Transparency Notice</label>
                <textarea
                  rows={2}
                  value={settingsDraft.shippingNotice}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, shippingNotice: e.target.value })
                  }
                  className="w-full p-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Instagram URL</label>
                  <input
                    type="url"
                    value={settingsDraft.instagramUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, instagramUrl: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">YouTube URL</label>
                  <input
                    type="url"
                    value={settingsDraft.youtubeUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, youtubeUrl: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-[#C9BDD9]">Pinterest URL</label>
                  <input
                    type="url"
                    value={settingsDraft.pinterestUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, pinterestUrl: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#080611] border border-[#C9BDD9]/20 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-sm font-medium cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Store Settings'}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
