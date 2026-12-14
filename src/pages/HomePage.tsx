import {
  ArrowRight,
  Gift,
  Minimize2,
  Sparkles,
  Usb,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { BundleSelector } from '../components/BundleSelector';
import { FaqAccordion } from '../components/FaqAccordion';
import { PageMeta } from '../components/PageMeta';
import { ResilientImage } from '../components/ResilientImage';
import { WaitlistForm } from '../components/WaitlistForm';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { PRODUCT_FAQS, PRODUCT_IMAGES } from '../data/defaults';
import {
  calculateOptimalBundlePricing,
  formatCentsUSD,
  getProductBundlePricing,
} from '../lib/pricing';

const BENEFITS = [
  {
    icon: Sparkles,
    title: 'Colorful Ambient Lighting',
    description:
      'Projects swirling galaxy blue and nebula violet tones across darkened walls and ceilings for a serene night atmosphere.',
  },
  {
    icon: Usb,
    title: 'Convenient USB Power',
    description:
      'Includes a 1-metre USB power cable compatible with standard 5V USB ports, bedside adapters, laptops, and power banks.',
  },
  {
    icon: Minimize2,
    title: 'Compact Design',
    description:
      'At approximately 9 × 8 cm and 146 g, the streamlined dome sits unobtrusively on nightstands, shelves, and gaming desks.',
  },
  {
    icon: Gift,
    title: 'Thoughtful Gift Idea',
    description:
      'An accessible, memorable keepsake for students, couples, gamers, and friends celebrating holidays or birthdays.',
  },
];

const LIFESTYLE_EXPERIENCES = [
  {
    title: 'Cozy Bedroom',
    subtitle: 'Unwind Under the Stars',
    description:
      'Soften late-night routines with calm cosmic ceiling light beside your nightstand, candle, or evening book.',
    image: PRODUCT_IMAGES.bedroomAfter,
    alt: 'Cozy modern bedroom illuminated by Bloomora GalaxyGlow starry ceiling projection',
  },
  {
    title: 'Gaming Setup',
    subtitle: 'Level Up Your Space',
    description:
      'Frame your monitor and desk in subtle deep-space blues and violets without bulky strip installations.',
    image: PRODUCT_IMAGES.gamingSetup,
    alt: 'Young gamer smiling at desk setup lit by Bloomora GalaxyGlow projection',
  },
  {
    title: 'Romantic Date Night',
    subtitle: 'Moments Made for Two',
    description:
      'Set an unhurried, intimate mood at home for slow evenings, movies, and memorable shared conversations.',
    image: PRODUCT_IMAGES.dateNight,
    alt: 'Couple relaxing together indoors beneath a swirling purple and blue GalaxyGlow projection',
  },
  {
    title: 'Christmas Celebration',
    subtitle: 'A Little Holiday Magic',
    description:
      'Pair warm evergreen tree lights with gentle celestial shimmer during cozy winter family gatherings.',
    image: PRODUCT_IMAGES.christmas,
    alt: 'Friends laughing in a holiday living room with Christmas trees and GalaxyGlow ceiling stars',
  },
  {
    title: "New Year's Eve",
    subtitle: 'Welcome the New Year in Color',
    description:
      'Elevate midnight toasts and living room countdowns with an effortless canopy of swirling blue-violet light.',
    image: PRODUCT_IMAGES.newYear,
    alt: 'Friends toasting New Year Eve beneath GalaxyGlow starry sky ceiling light',
  },
  {
    title: 'Birthday Celebration',
    subtitle: 'Make Every Moment Shine',
    description:
      'Turn intimate dinner tables and surprise parties into glowing keepsake nights with plug-and-play ease.',
    image: PRODUCT_IMAGES.birthday,
    alt: 'Friends celebrating a birthday around a candlelit cake with GalaxyGlow ceiling projection',
  },
];

export function HomePage() {
  const { product, settings } = useStore();
  const { addItem } = useCart();
  const prefersReducedMotion = useReducedMotion();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(2);

  const gallery = product.images.length > 0 ? product.images : [PRODUCT_IMAGES.heroStudio];
  const activeImage = gallery[selectedImageIdx] || gallery[0];
  const bundleConfig = getProductBundlePricing(product);
  const selectedPricing = calculateOptimalBundlePricing(quantity, bundleConfig);

  const handleAddToCart = () => {
    addItem(
      {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        unitPriceCents: bundleConfig.soloPriceCents,
        image: gallery[0],
      },
      quantity
    );
  };

  return (
    <>
      <PageMeta
        title="Bloomora – Your Room. Your Universe."
        description="Transform ordinary nights into extraordinary moments with Bloomora GalaxyGlow, a compact USB galaxy starry sky LED projector."
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#080611] border-b border-[#C9BDD9]/10">
        <div
          className="cosmic-starfield absolute inset-0 opacity-60 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -top-40 right-0 w-[620px] h-[620px] rounded-full bg-[#9671C7]/16 blur-[130px] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 left-0 w-[520px] h-[520px] rounded-full bg-[#4169E1]/16 blur-[130px] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-22 lg:py-26">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs sm:text-sm text-[#E8C6F5] tracking-wide">
                {product.name} · Planned Launch Price {formatCentsUSD(bundleConfig.soloPriceCents)} USD
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white leading-[1.08] text-balance">
                Your Room. Your Universe.
              </h1>

              <p className="text-base sm:text-lg text-[#C9BDD9] leading-relaxed max-w-xl">
                Transform ordinary nights into extraordinary moments with GalaxyGlow.
              </p>

              {/* Primary CTA: Join the Waitlist during pre-launch */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <a
                  href="#waitlist"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] hover:opacity-95 text-white text-sm font-medium transition-opacity shadow-[0_0_28px_rgba(150,113,199,0.38)] whitespace-nowrap shrink-0"
                >
                  <span>Join the Waitlist</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <Link
                  to="/product/galaxyglow"
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-[#100B21]/85 hover:bg-[#191233] border border-[#C9BDD9]/25 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Discover GalaxyGlow
                </Link>
              </div>

              <div className="pt-4 border-t border-[#C9BDD9]/12 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#C9BDD9]">
                <span>USB Powered (1m Cable)</span>
                <span aria-hidden="true">·</span>
                <span>Compact 9 × 8 cm Footprint</span>
                <span aria-hidden="true">·</span>
                <a
                  href="#room-transformation"
                  className="text-[#E8C6F5] hover:text-white underline underline-offset-4"
                >
                  Explore the Experience
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-2xl overflow-hidden border border-[#C9BDD9]/15 bg-[#100B21] shadow-2xl">
                <div className="aspect-video lg:aspect-[4/3]">
                  <ResilientImage
                    src={PRODUCT_IMAGES.heroStudio}
                    alt="Bloomora GalaxyGlow compact black and royal-blue dome projector with USB cable"
                    eager
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-5 py-3.5 bg-[#080611]/92 border-t border-[#C9BDD9]/10 flex items-center justify-between gap-4 text-xs text-[#C9BDD9]">
                  <span className="truncate">{product.subtitle}</span>
                  <span className="font-semibold text-white tabular-nums shrink-0">
                    {formatCentsUSD(bundleConfig.soloPriceCents)} USD
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Product Benefits (4 Feature Cards) */}
      <section className="py-20 sm:py-24 bg-[#080611]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Designed for Calm Spaces</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white text-balance">
              Effortless Atmosphere, Down to Every Detail
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {BENEFITS.map((benefit, idx) => {
              const Icon = benefit.icon;
              return (
                <motion.div
                  key={benefit.title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="p-6 rounded-2xl bg-[#100B21]/80 backdrop-blur-sm border border-[#C9BDD9]/12 hover:border-[#9671C7]/45 transition-colors duration-200 space-y-4"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#080611] border border-[#9671C7]/30 flex items-center justify-center text-[#E8C6F5]">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-white">
                    {benefit.title}
                  </h3>
                  <p className="text-sm text-[#C9BDD9] leading-relaxed">{benefit.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Before & After Room Transformation */}
      <section
        id="room-transformation"
        className="scroll-mt-28 py-20 sm:py-24 bg-[#100B21]/45 border-y border-[#C9BDD9]/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs text-[#E8C6F5] tracking-wide">Room Transformation</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white text-balance">
                See How Light Redefines the Same Room
              </h2>
            </div>
            <p className="text-sm text-[#C9BDD9] max-w-md">
              Slide across the identical bedroom scene to compare standard evening light against
              illustrative cosmic projection.
            </p>
          </div>

          <BeforeAfterSlider
            beforeSrc={PRODUCT_IMAGES.bedroomBefore}
            afterSrc={PRODUCT_IMAGES.bedroomAfter}
          />
        </div>
      </section>

      {/* Lifestyle Experience Section (6 Cards with Real Images) */}
      <section className="py-20 sm:py-24 bg-[#080611]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs text-[#E8C6F5] tracking-wide">Lifestyle Experience</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white text-balance">
                Made for Quiet Nights and Celebrations Alike
              </h2>
            </div>
            <p className="text-xs text-[#C9BDD9]/75 max-w-sm">
              Lifestyle photography shown as illustrative atmosphere scenes until final product
              performance testing is complete.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {LIFESTYLE_EXPERIENCES.map((item) => (
              <article
                key={item.title}
                className="group rounded-2xl overflow-hidden bg-[#100B21] border border-[#C9BDD9]/12 hover:border-[#9671C7]/45 transition-all duration-200 hover:-translate-y-0.5 flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#080611]">
                  <ResilientImage
                    src={item.image}
                    alt={item.alt}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 space-y-2 flex-1">
                  <p className="text-xs text-[#E8C6F5]/90">{item.subtitle}</p>
                  <h3 className="font-display text-xl font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-[#C9BDD9] leading-relaxed">{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Product Showcase */}
      <section className="py-20 sm:py-24 bg-[#100B21]/45 border-y border-[#C9BDD9]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Gallery Column */}
            <div className="lg:col-span-6 space-y-4">
              <div className="aspect-square rounded-2xl overflow-hidden bg-[#080611] border border-[#C9BDD9]/15">
                <ResilientImage
                  src={activeImage}
                  alt={`${product.name} preview ${selectedImageIdx + 1}`}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="grid grid-cols-4 gap-3">
                {gallery.slice(0, 4).map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View product image ${idx + 1}`}
                    className={`aspect-square rounded-xl overflow-hidden border transition-colors cursor-pointer ${
                      selectedImageIdx === idx
                        ? 'border-[#9671C7] ring-2 ring-[#9671C7]/40'
                        : 'border-[#C9BDD9]/15 hover:border-[#C9BDD9]/40 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={imgUrl}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      sizes="160px"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Product Details & Purchase Module (No Supplier SKU) */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <p className="text-xs text-[#E8C6F5] tracking-wide">
                  {product.preLaunch ? 'Pre-Launch Edition · United States' : 'Available'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                  {product.name}
                </h2>
                <p className="text-sm text-[#C9BDD9]">{product.subtitle}</p>
                <div className="flex flex-wrap items-baseline gap-3 pt-1">
                  <span className="text-3xl font-semibold text-white tabular-nums">
                    {formatCentsUSD(selectedPricing.finalTotalCents)}
                  </span>
                  {selectedPricing.savingsCents > 0 && (
                    <span className="text-base text-[#C9BDD9]/60 line-through tabular-nums">
                      {formatCentsUSD(selectedPricing.regularTotalCents)}
                    </span>
                  )}
                  <span className="text-sm text-[#C9BDD9]">
                    USD · {selectedPricing.activeTierLabel} · Planned Launch Price
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#C9BDD9] leading-relaxed">
                {product.shortDescription}
              </p>

              {/* Selectable Bundle Pricing Cards (Duo Glow Default) */}
              <BundleSelector
                product={product}
                selectedQuantity={quantity}
                onQuantityChange={setQuantity}
                thumbnailUrl={gallery[0]}
              />

              {/* Listed Specifications (Customer-Facing, No SKU) */}
              <div className="rounded-xl bg-[#080611]/85 border border-[#C9BDD9]/12 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">Specifications</h3>
                  <span className="text-xs text-[#C9BDD9]/75">Pending confirmation</span>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                  <div>
                    <dt className="text-xs text-[#C9BDD9]/75">Power Source</dt>
                    <dd className="text-white">{product.powerSource}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#C9BDD9]/75">Approximate Dimensions</dt>
                    <dd className="text-white tabular-nums">{product.dimensions}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#C9BDD9]/75">Approximate Weight</dt>
                    <dd className="text-white tabular-nums">{product.weight}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#C9BDD9]/75">USB Cable Length</dt>
                    <dd className="text-white tabular-nums">{product.cableLength}</dd>
                  </div>
                </dl>
              </div>

              {/* Primary Waitlist CTA + Pre-Launch Bundle Cart Preview */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <a
                    href="#waitlist"
                    className="sm:flex-1 h-12 px-6 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] hover:opacity-95 text-white text-sm font-medium inline-flex items-center justify-center transition-opacity shadow-[0_0_28px_rgba(150,113,199,0.3)] whitespace-nowrap"
                  >
                    Join the Waitlist
                  </a>
                  <Link
                    to="/product/galaxyglow"
                    className="h-12 px-5 rounded-xl border border-[#C9BDD9]/25 hover:border-[#C9BDD9]/50 text-white text-sm font-medium inline-flex items-center justify-center transition-colors whitespace-nowrap"
                  >
                    Full Product Details
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full h-12 px-5 rounded-xl bg-[#080611] hover:bg-[#191233] border border-[#C9BDD9]/25 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Add {quantity <= 3 ? selectedPricing.activeTierLabel : `${quantity} Projectors`} to
                  Cart · {formatCentsUSD(selectedPricing.finalTotalCents)}
                </button>
              </div>

              <p className="text-xs text-[#C9BDD9]/80">
                Pre-launch notice: Live checkout is disabled until physical product inspection and
                verified payment gateway setup are complete.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editable Seasonal Collection */}
      <section className="py-20 sm:py-24 bg-[#080611]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Seasonal Editions</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white text-balance">
              {settings.seasonalHeadline || 'Curated Cosmic Atmosphere for Every Season'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-7 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-3">
              <p className="text-xs text-[#E8C6F5]">Winter Season</p>
              <h3 className="font-display text-2xl font-semibold text-white">Christmas</h3>
              <p className="text-sm text-[#C9BDD9] leading-relaxed">{product.christmasCampaign}</p>
            </div>

            <div className="p-7 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-3">
              <p className="text-xs text-[#E8C6F5]">Celebration Edit</p>
              <h3 className="font-display text-2xl font-semibold text-white">New Year 2027</h3>
              <p className="text-sm text-[#C9BDD9] leading-relaxed">{product.newYearCampaign}</p>
            </div>

            <div className="p-7 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-3">
              <p className="text-xs text-[#E8C6F5]">Romantic Gifting</p>
              <h3 className="font-display text-2xl font-semibold text-white">Valentine's Day</h3>
              <p className="text-sm text-[#C9BDD9] leading-relaxed">
                {product.valentinesCampaign}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 sm:py-24 bg-[#100B21]/40 border-t border-[#C9BDD9]/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-3">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Questions & Transparency</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <FaqAccordion items={PRODUCT_FAQS} />
        </div>
      </section>

      {/* Newsletter & Waitlist Section */}
      <section
        id="waitlist"
        className="scroll-mt-28 py-20 sm:py-28 bg-gradient-to-b from-[#080611] via-[#100B21] to-[#080611] border-t border-[#C9BDD9]/10"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <div className="space-y-3">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Pre-Launch Priority List</p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-white text-balance">
              Be Part of Our Universe.
            </h2>
            <p className="text-sm sm:text-base text-[#C9BDD9] max-w-xl mx-auto leading-relaxed">
              Register for launch notifications when Bloomora GalaxyGlow opens for United States
              orders.
            </p>
          </div>

          <div className="text-left p-6 sm:p-8 rounded-2xl bg-[#100B21]/90 border border-[#C9BDD9]/15">
            <WaitlistForm source="homepage" />
          </div>
        </div>
      </section>
    </>
  );
}
