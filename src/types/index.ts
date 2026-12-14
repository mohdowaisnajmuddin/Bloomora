export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Submitted to Supplier'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded' | 'Failed';

export type WaitlistSource = 'homepage' | 'product_page' | 'cart' | 'footer';

export interface ProductData {
  id: string;
  name: string;
  subtitle: string;
  sku: string;
  price: number;
  soloPriceCents: number;
  duoPriceCents: number;
  trioPriceCents: number;
  currency: 'USD';
  available: boolean;
  preLaunch: boolean;
  shortDescription: string;
  fullDescription: string;
  images: string[];
  videoUrl: string;
  powerSource: string;
  dimensions: string;
  weight: string;
  cableLength: string;
  christmasCampaign: string;
  newYearCampaign: string;
  valentinesCampaign: string;
  updatedAt?: unknown;
}

export interface StoreSettings {
  preLaunchMode: boolean;
  productAvailable: boolean;
  checkoutEnabled: boolean;
  currency: 'USD';
  announcementText: string;
  seasonalHeadline: string;
  contactEmail: string;
  shippingNotice: string;
  instagramUrl: string;
  youtubeUrl: string;
  pinterestUrl: string;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  shippingAddress?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WaitlistEntry {
  id: string;
  email: string;
  emailHash: string;
  consentAccepted: boolean;
  source: WaitlistSource;
  occasionInterest?: string;
  status: 'subscribed' | 'notified';
  createdAt?: unknown;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  productSku: string;
  productTitle: string;
  quantity: number;
  unitPrice: number;
  sellingTotal: number;
  supplierCost: number;
  shippingCharge: number;
  cjOrderId?: string;
  trackingNumber?: string;
  shippingCarrier?: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unitPriceCents: number;
  image: string;
  quantity: number;
}
