import type { ProductData, StoreSettings } from '../types';

export const PRODUCT_IMAGES = {
  heroStudio: '/src/assets/images/webp/galaxyglow_hero.webp',
  detailAngle: '/src/assets/images/webp/galaxyglow_detail.webp',
  bedroomAfter: '/src/assets/images/webp/galaxyglow_bedroom_after.webp',
  bedroomBefore: '/src/assets/images/webp/galaxyglow_bedroom_before.webp',
  gamingSetup: '/src/assets/images/webp/galaxyglow_gaming.webp',
  dateNight: '/src/assets/images/webp/galaxyglow_date_night.webp',
  christmas: '/src/assets/images/webp/galaxyglow_christmas.webp',
  newYear: '/src/assets/images/webp/galaxyglow_newyear.webp',
  birthday: '/src/assets/images/webp/galaxyglow_birthday.webp',
} as const;

export const DEFAULT_PRODUCT: ProductData = {
  id: 'galaxyglow',
  name: 'Bloomora GalaxyGlow',
  subtitle: 'Galaxy Starry Sky LED Projector USB Nightlight',
  sku: 'CJJT205413801AZ',
  price: 21.5,
  soloPriceCents: 2150,
  duoPriceCents: 3999,
  trioPriceCents: 5499,
  currency: 'USD',
  available: false,
  preLaunch: true,
  shortDescription:
    'A compact USB-powered starry sky LED projector designed to bathe bedrooms, desks, and evening gatherings in soft cosmic ambient light.',
  fullDescription:
    'Bloomora GalaxyGlow brings calm celestial atmosphere into everyday rooms without bulky hardware. Measuring approximately 9 × 8 cm and powered via a 1-metre USB cable, the compact dome sits effortlessly on a nightstand, study desk, or coffee table to cast soothing blue and violet cosmic tones across your space. Currently in pre-launch evaluation prior to general US release.',
  images: [
    PRODUCT_IMAGES.heroStudio,
    PRODUCT_IMAGES.detailAngle,
    PRODUCT_IMAGES.bedroomAfter,
    PRODUCT_IMAGES.gamingSetup,
    PRODUCT_IMAGES.dateNight,
    PRODUCT_IMAGES.christmas,
    PRODUCT_IMAGES.newYear,
    PRODUCT_IMAGES.birthday,
  ],
  videoUrl: '',
  powerSource: 'USB (5V standard USB power)',
  dimensions: 'Approx. 9 × 8 cm',
  weight: 'Approx. 146 g (listed)',
  cableLength: 'Approx. 1 metre',
  christmasCampaign:
    'Create a calm winter sanctuary beside the tree or gift a compact piece of night-sky wonder for cozy December evenings.',
  newYearCampaign:
    'Welcome 2027 beneath a canopy of deep space blues and nebula violets—an effortless backdrop for intimate countdowns at home.',
  valentinesCampaign:
    'Set an unhurried, romantic evening mood for quiet dinners, movie nights, and thoughtful keepsake gifting.',
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  preLaunchMode: true,
  productAvailable: false,
  checkoutEnabled: false,
  currency: 'USD',
  announcementText: 'Discover a whole new atmosphere with GalaxyGlow.',
  seasonalHeadline: 'Curated Cosmic Atmosphere for Every Season',
  contactEmail: 'support@bloomora.store',
  shippingNotice:
    'Estimated US transit timelines and carrier partners are pending final supplier confirmation before public launch.',
  instagramUrl: 'https://instagram.com',
  youtubeUrl: 'https://youtube.com',
  pinterestUrl: 'https://pinterest.com',
};

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  verificationNote?: string;
}

export const PRODUCT_FAQS: FAQItem[] = [
  {
    id: 'how-it-works',
    question: 'How does GalaxyGlow work?',
    answer:
      'GalaxyGlow uses internal LED illumination beneath a translucent patterned dome to project ambient starry sky and cosmic light effects onto nearby walls and ceilings when placed in a darkened room.',
    verificationNote: 'Optical pattern specifics are pending final supplier sample verification.',
  },
  {
    id: 'power-source',
    question: 'How is the projector powered?',
    answer:
      'According to supplier specifications, GalaxyGlow is powered by a 1-metre USB cable connected to a standard USB power source such as a laptop, power bank, or compatible USB wall adapter (adapter not included).',
  },
  {
    id: 'dimensions',
    question: 'What are its dimensions?',
    answer:
      'The unit is listed with compact approximate dimensions of 9 × 8 cm and a listed weight of 146 g, making it easy to place on nightstands, shelves, or desks.',
    verificationNote: 'Supplier-listed measurements pending physical inspection.',
  },
  {
    id: 'package-contents',
    question: 'What is included in the package?',
    answer:
      'The package is listed to include the GalaxyGlow LED projector unit and a 1-metre USB power cable.',
    verificationNote: 'Final retail packaging inserts and user manual details pending supplier confirmation.',
  },
  {
    id: 'lighting-modes',
    question: 'What lighting modes are available?',
    answer:
      'Exact lighting mode sequences, color presets, rotation controls, and button functions are currently pending final physical sample verification from the supplier and will be published before orders open.',
    verificationNote: 'Pending supplier confirmation.',
  },
  {
    id: 'shipping-time',
    question: 'How long does shipping take?',
    answer:
      'Bloomora is currently in pre-launch mode. Final US shipping carriers, processing windows, and delivery time estimates are pending supplier warehouse and fulfillment verification before checkout opens.',
    verificationNote: 'Pending supplier confirmation.',
  },
  {
    id: 'return-policy',
    question: 'What is the return policy?',
    answer:
      'Our draft return framework aims to provide straightforward returns for damaged or defective arrivals within a defined post-delivery window. Complete eligibility terms will be finalized prior to launch.',
    verificationNote: 'Draft policy pending final business confirmation.',
  },
];

export const ORDER_STATUS_OPTIONS = [
  'Pending',
  'Confirmed',
  'Submitted to Supplier',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Refunded',
] as const;

export const PAYMENT_STATUS_OPTIONS = ['Pending', 'Paid', 'Refunded', 'Failed'] as const;

export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
