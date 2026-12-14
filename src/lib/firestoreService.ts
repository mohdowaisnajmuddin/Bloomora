import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DEFAULT_PRODUCT, DEFAULT_STORE_SETTINGS } from '../data/defaults';
import type {
  OrderRecord,
  ProductData,
  StoreSettings,
  UserProfile,
  WaitlistEntry,
  WaitlistSource,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_BUNDLE_CENTS, getProductBundlePricing, sanitizeCents } from './pricing';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sha256Hex(input: string): Promise<string> {
  const normalized = input.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function fetchStorefrontData(): Promise<{
  product: ProductData;
  settings: StoreSettings;
  isDefaultFallback: boolean;
}> {
  let product = DEFAULT_PRODUCT;
  let settings = DEFAULT_STORE_SETTINGS;
  let hasProductDoc = false;
  let hasSettingsDoc = false;

  try {
    const productSnap = await getDoc(doc(db, 'products', 'galaxyglow'));
    if (productSnap.exists()) {
      const merged = {
        ...DEFAULT_PRODUCT,
        ...(productSnap.data() as Partial<ProductData>),
        id: 'galaxyglow',
      };
      const bundlePricing = getProductBundlePricing(merged);
      product = {
        ...merged,
        soloPriceCents: bundlePricing.soloPriceCents,
        duoPriceCents: bundlePricing.duoPriceCents,
        trioPriceCents: bundlePricing.trioPriceCents,
        price: Number((bundlePricing.soloPriceCents / 100).toFixed(2)),
      };
      hasProductDoc = true;
    }
  } catch (error) {
    console.warn('Using default product data until Firestore catalog is initialized:', error);
  }

  try {
    const settingsSnap = await getDoc(doc(db, 'storeSettings', 'global'));
    if (settingsSnap.exists()) {
      settings = { ...DEFAULT_STORE_SETTINGS, ...(settingsSnap.data() as Partial<StoreSettings>) };
      hasSettingsDoc = true;
    }
  } catch (error) {
    console.warn('Using default store settings until Firestore config is initialized:', error);
  }

  return {
    product,
    settings,
    isDefaultFallback: !(hasProductDoc && hasSettingsDoc),
  };
}

let lastWaitlistSubmitMs = 0;

export async function checkTurnstileWaitlistStatus(): Promise<{
  configured: boolean;
  siteKey: string;
}> {
  const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();
  if (!siteKey || siteKey === 'MY_TURNSTILE_SITE_KEY') {
    return { configured: false, siteKey: '' };
  }

  try {
    const res = await fetch('/api/waitlist/verify-turnstile', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { configured: false, siteKey };
    const data = (await res.json()) as {
      configured?: boolean;
      serverSecretConfigured?: boolean;
    };
    const serverReady = Boolean(data.serverSecretConfigured ?? data.configured);
    return { configured: serverReady, siteKey };
  } catch {
    return { configured: false, siteKey };
  }
}

export async function registerForWaitlist(params: {
  email: string;
  consentAccepted: boolean;
  source: WaitlistSource;
  occasionInterest?: string;
  honeypot?: string;
  turnstileToken?: string;
}): Promise<{ status: 'success' | 'duplicate' | 'error'; message: string }> {
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return { status: 'error', message: 'Submission rejected by automated bot protection.' };
  }

  const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();
  if (!siteKey || siteKey === 'MY_TURNSTILE_SITE_KEY') {
    return {
      status: 'error',
      message:
        'Public waitlist submissions are disabled until Cloudflare Turnstile verification is configured.',
    };
  }

  const token = (params.turnstileToken || '').trim();
  if (!token) {
    return {
      status: 'error',
      message: 'Please complete the Cloudflare Turnstile verification check before submitting.',
    };
  }

  const now = Date.now();
  if (now - lastWaitlistSubmitMs < 3000) {
    return {
      status: 'error',
      message: 'Please wait a moment before submitting another request.',
    };
  }

  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || cleanEmail.length > 160 || !EMAIL_REGEX.test(cleanEmail)) {
    return { status: 'error', message: 'Please enter a valid email address.' };
  }

  if (!params.consentAccepted) {
    return {
      status: 'error',
      message: 'Please confirm your consent to receive GalaxyGlow launch updates.',
    };
  }

  // Server-side Cloudflare Turnstile token verification
  try {
    const verifyRes = await fetch('/api/waitlist/verify-turnstile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    const verifyData = (await verifyRes.json()) as {
      verified?: boolean;
      configured?: boolean;
      error?: string;
    };

    if (!verifyRes.ok || !verifyData.verified) {
      return {
        status: 'error',
        message:
          verifyData.error ||
          'Cloudflare Turnstile verification could not be confirmed. Waitlist signup paused.',
      };
    }
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach verification server. Public waitlist submission was blocked.',
    };
  }

  lastWaitlistSubmitMs = now;

  try {
    const emailHash = await sha256Hex(cleanEmail);
    const waitlistRef = doc(db, 'waitlist', emailHash);
    const payload = {
      email: cleanEmail,
      emailHash,
      consentAccepted: true,
      source: params.source,
      occasionInterest: (params.occasionInterest || 'General Launch').slice(0, 60),
      status: 'subscribed',
      createdAt: serverTimestamp(),
    };

    await setDoc(waitlistRef, payload);
    return {
      status: 'success',
      message: 'You are on the Bloomora GalaxyGlow waitlist. We will email you when orders open.',
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    // Deterministic doc ID causes create-only rule to reject duplicate registrations cleanly
    if (msg.includes('already-exists') || msg.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
      return {
        status: 'duplicate',
        message: 'This email is already registered on the GalaxyGlow launch waitlist.',
      };
    }
    return {
      status: 'error',
      message: 'We could not complete your registration right now. Please try again shortly.',
    };
  }
}

export async function getCustomerProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertCustomerProfile(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const cleanPayload: Record<string, unknown> = {
    uid,
    email: profile.email.trim().slice(0, 160),
    displayName: (profile.displayName.trim() || 'Bloomora Customer').slice(0, 100),
    updatedAt: serverTimestamp(),
  };

  if (profile.phone !== undefined) cleanPayload.phone = profile.phone.trim().slice(0, 30);
  if (profile.shippingAddress !== undefined)
    cleanPayload.shippingAddress = profile.shippingAddress.trim().slice(0, 300);
  if (profile.city !== undefined) cleanPayload.city = profile.city.trim().slice(0, 100);
  if (profile.state !== undefined) cleanPayload.state = profile.state.trim().slice(0, 100);
  if (profile.postalCode !== undefined) cleanPayload.postalCode = profile.postalCode.trim().slice(0, 24);
  if (profile.country !== undefined) cleanPayload.country = profile.country.trim().slice(0, 80);

  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), cleanPayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fetchCustomerOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, 'orders'),
      where('customerUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Admin Operations ---

export async function initializeStoreDefaultsInFirestore(): Promise<void> {
  try {
    await setDoc(doc(db, 'products', 'galaxyglow'), {
      ...DEFAULT_PRODUCT,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products/galaxyglow');
  }

  try {
    await setDoc(doc(db, 'storeSettings', 'global'), {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storeSettings/global');
  }
}

export async function saveProductAdmin(product: ProductData): Promise<void> {
  const path = `products/${product.id}`;
  const images = product.images.filter((url) => url.trim().length > 0).slice(0, 10);
  if (images.length === 0) {
    throw new Error('At least one product image URL is required.');
  }
  const soloPriceCents = sanitizeCents(
    product.soloPriceCents,
    Math.round(Math.max(0, Number(product.price) || 0) * 100) || DEFAULT_BUNDLE_CENTS.soloPriceCents
  );
  const duoPriceCents = sanitizeCents(product.duoPriceCents, DEFAULT_BUNDLE_CENTS.duoPriceCents);
  const trioPriceCents = sanitizeCents(product.trioPriceCents, DEFAULT_BUNDLE_CENTS.trioPriceCents);

  const payload = {
    id: product.id,
    name: product.name.trim().slice(0, 120),
    subtitle: product.subtitle.trim().slice(0, 200),
    sku: product.sku.trim().slice(0, 60),
    price: Number((soloPriceCents / 100).toFixed(2)),
    soloPriceCents,
    duoPriceCents,
    trioPriceCents,
    currency: 'USD' as const,
    available: Boolean(product.available),
    preLaunch: Boolean(product.preLaunch),
    shortDescription: product.shortDescription.trim().slice(0, 500),
    fullDescription: product.fullDescription.trim().slice(0, 2500),
    images,
    videoUrl: (product.videoUrl || '').trim().slice(0, 500),
    powerSource: (product.powerSource || '').trim().slice(0, 100),
    dimensions: (product.dimensions || '').trim().slice(0, 100),
    weight: (product.weight || '').trim().slice(0, 100),
    cableLength: (product.cableLength || '').trim().slice(0, 100),
    christmasCampaign: (product.christmasCampaign || '').trim().slice(0, 400),
    newYearCampaign: (product.newYearCampaign || '').trim().slice(0, 400),
    valentinesCampaign: (product.valentinesCampaign || '').trim().slice(0, 400),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', product.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveStoreSettingsAdmin(settings: StoreSettings): Promise<void> {
  const path = 'storeSettings/global';
  const payload = {
    preLaunchMode: Boolean(settings.preLaunchMode),
    productAvailable: Boolean(settings.productAvailable),
    checkoutEnabled: Boolean(settings.checkoutEnabled),
    currency: 'USD' as const,
    announcementText: settings.announcementText.trim().slice(0, 180),
    seasonalHeadline: (settings.seasonalHeadline || '').trim().slice(0, 180),
    contactEmail: settings.contactEmail.trim().slice(0, 160),
    shippingNotice: (settings.shippingNotice || '').trim().slice(0, 400),
    instagramUrl: (settings.instagramUrl || '').trim().slice(0, 240),
    youtubeUrl: (settings.youtubeUrl || '').trim().slice(0, 240),
    pinterestUrl: (settings.pinterestUrl || '').trim().slice(0, 240),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'storeSettings', 'global'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllWaitlistAdmin(): Promise<WaitlistEntry[]> {
  const path = 'waitlist';
  try {
    const q = query(collection(db, 'waitlist'), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<WaitlistEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateWaitlistStatusAdmin(
  waitlistId: string,
  status: 'subscribed' | 'notified'
): Promise<void> {
  const path = `waitlist/${waitlistId}`;
  try {
    await updateDoc(doc(db, 'waitlist', waitlistId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWaitlistEntryAdmin(waitlistId: string): Promise<void> {
  const path = `waitlist/${waitlistId}`;
  try {
    await deleteDoc(doc(db, 'waitlist', waitlistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createManualOrderAdmin(
  order: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const safeId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `orders/${safeId}`;
  const payload = {
    orderNumber: order.orderNumber.trim().slice(0, 40),
    customerUid: (order.customerUid || '').trim().slice(0, 128),
    customerName: order.customerName.trim().slice(0, 120),
    customerEmail: order.customerEmail.trim().slice(0, 160),
    customerPhone: (order.customerPhone || '').trim().slice(0, 30),
    shippingAddress: order.shippingAddress.trim().slice(0, 300),
    shippingCity: order.shippingCity.trim().slice(0, 100),
    shippingState: order.shippingState.trim().slice(0, 100),
    shippingPostalCode: order.shippingPostalCode.trim().slice(0, 24),
    shippingCountry: order.shippingCountry.trim().slice(0, 80),
    productSku: order.productSku.trim().slice(0, 60),
    productTitle: order.productTitle.trim().slice(0, 120),
    quantity: Math.max(1, Math.min(100, Math.round(Number(order.quantity)))),
    unitPrice: Number(order.unitPrice),
    sellingTotal: Number(order.sellingTotal),
    supplierCost: Number(order.supplierCost),
    shippingCharge: Number(order.shippingCharge),
    cjOrderId: (order.cjOrderId || '').trim().slice(0, 80),
    trackingNumber: (order.trackingNumber || '').trim().slice(0, 80),
    shippingCarrier: (order.shippingCarrier || '').trim().slice(0, 80),
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    adminNotes: (order.adminNotes || '').trim().slice(0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', safeId), payload);
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateManualOrderAdmin(
  orderId: string,
  order: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `orders/${orderId}`;
  const payload = {
    orderNumber: order.orderNumber.trim().slice(0, 40),
    customerUid: (order.customerUid || '').trim().slice(0, 128),
    customerName: order.customerName.trim().slice(0, 120),
    customerEmail: order.customerEmail.trim().slice(0, 160),
    customerPhone: (order.customerPhone || '').trim().slice(0, 30),
    shippingAddress: order.shippingAddress.trim().slice(0, 300),
    shippingCity: order.shippingCity.trim().slice(0, 100),
    shippingState: order.shippingState.trim().slice(0, 100),
    shippingPostalCode: order.shippingPostalCode.trim().slice(0, 24),
    shippingCountry: order.shippingCountry.trim().slice(0, 80),
    productSku: order.productSku.trim().slice(0, 60),
    productTitle: order.productTitle.trim().slice(0, 120),
    quantity: Math.max(1, Math.min(100, Math.round(Number(order.quantity)))),
    unitPrice: Number(order.unitPrice),
    sellingTotal: Number(order.sellingTotal),
    supplierCost: Number(order.supplierCost),
    shippingCharge: Number(order.shippingCharge),
    cjOrderId: (order.cjOrderId || '').trim().slice(0, 80),
    trackingNumber: (order.trackingNumber || '').trim().slice(0, 80),
    shippingCarrier: (order.shippingCarrier || '').trim().slice(0, 80),
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    adminNotes: (order.adminNotes || '').trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteManualOrderAdmin(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllCustomersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as UserProfile),
      uid: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateCustomerProfileAdmin(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}`;
  const cleanPayload: Record<string, unknown> = {
    email: profile.email.trim().slice(0, 160),
    displayName: (profile.displayName.trim() || 'Bloomora Customer').slice(0, 100),
    phone: (profile.phone || '').trim().slice(0, 30),
    shippingAddress: (profile.shippingAddress || '').trim().slice(0, 300),
    city: (profile.city || '').trim().slice(0, 100),
    state: (profile.state || '').trim().slice(0, 100),
    postalCode: (profile.postalCode || '').trim().slice(0, 24),
    country: (profile.country || 'United States').trim().slice(0, 80),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'users', uid), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

