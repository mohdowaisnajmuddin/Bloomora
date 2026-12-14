import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Lock,
  RotateCcw,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { BundleSelector } from '../components/BundleSelector';
import { FaqAccordion } from '../components/FaqAccordion';
import { PageMeta } from '../components/PageMeta';
import { ProductVideoPlayer } from '../components/ProductVideoPlayer';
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

export function ProductPage() {
  const { product, settings } = useStore();
  const { addItem } = useCart();

  const gallery =
    product.images.length >= 6
      ? product.images
      : [
          PRODUCT_IMAGES.heroStudio,
          PRODUCT_IMAGES.detailAngle,
          PRODUCT_IMAGES.bedroomAfter,
          PRODUCT_IMAGES.gamingSetup,
          PRODUCT_IMAGES.dateNight,
          PRODUCT_IMAGES.christmas,
          PRODUCT_IMAGES.newYear,
          PRODUCT_IMAGES.birthday,
        ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(2);
  const touchStartXRef = useRef<number | null>(null);

  const activeImage = gallery[activeIndex] || gallery[0];
  const isStudioShot = activeIndex < 2;
  const bundleConfig = getProductBundlePricing(product);
  const selectedPricing = calculateOptimalBundlePricing(quantity, bundleConfig);

  const goPrev = () => {
    setActiveIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) >= 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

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
        title={`${product.name} – From ${formatCentsUSD(bundleConfig.soloPriceCents)} USD | Bloomora`}
        description={product.shortDescription}
      />

      <div className="bg-[#080611] min-h-screen pb-24 md:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-20">
          {/* Top Split: Sticky Gallery + Contiguous Purchase Module */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Gallery with Swipe, Prev/Next & Lightbox Zoom */}
            <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-28">
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#100B21] border border-[#C9BDD9]/15 group select-none"
              >
                <ResilientImage
                  src={activeImage}
                  alt={`${product.name} view ${activeIndex + 1} of ${gallery.length}`}
                  eager={activeIndex === 0}
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />

                {/* Previous / Next Gallery Buttons */}
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous product image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#080611]/80 hover:bg-[#100B21] border border-[#C9BDD9]/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next product image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#080611]/80 hover:bg-[#100B21] border border-[#C9BDD9]/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Caption + Counter + Zoom */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="max-w-[66%] truncate px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-[#080611]/85 border border-[#C9BDD9]/15 text-[11px] sm:text-xs text-[#C9BDD9] backdrop-blur-sm">
                    <span className="sm:hidden">{isStudioShot ? 'Studio' : 'Lifestyle'}</span>
                    <span className="hidden sm:inline">
                      {isStudioShot ? 'Studio Product View' : 'Illustrative Lifestyle Scene'}
                    </span>{' '}
                    ·{' '}
                    <span className="tabular-nums text-white">
                      {activeIndex + 1} / {gallery.length}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    aria-label="Zoom product image"
                    className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg bg-[#080611]/85 hover:bg-[#100B21] border border-[#C9BDD9]/25 text-[11px] sm:text-xs text-white backdrop-blur-sm transition-colors shrink-0 cursor-pointer"
                  >
                    <Expand className="w-3.5 h-3.5 text-[#E8C6F5]" aria-hidden="true" />
                    <span>Zoom</span>
                  </button>
                </div>
              </div>

              {/* Thumbnail Strip (6+ Images) */}
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select product image ${idx + 1}`}
                    className={`aspect-square rounded-xl overflow-hidden border transition-all cursor-pointer ${
                      activeIndex === idx
                        ? 'border-[#9671C7] ring-2 ring-[#9671C7]/45 opacity-100'
                        : 'border-[#C9BDD9]/15 hover:border-[#C9BDD9]/45 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={imgUrl}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      sizes="120px"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Demonstration Video Player */}
              <div className="pt-4">
                <ProductVideoPlayer
                  videoUrl={product.videoUrl}
                  posterUrl={PRODUCT_IMAGES.bedroomAfter}
                />
              </div>
            </div>

            {/* Right: Contiguous Purchase Module (No Supplier SKU) */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
              <div className="space-y-2.5">
                <p className="text-xs text-[#E8C6F5] tracking-wide">
                  {product.preLaunch ? 'Pre-Launch Edition · United States' : 'Available'}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                  {product.name}
                </h1>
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
                {selectedPricing.savingsCents > 0 && (
                  <p className="text-xs font-medium text-[#E8C6F5] tabular-nums">
                    Bundle savings: {formatCentsUSD(selectedPricing.savingsCents)} vs. buying{' '}
                    {quantity} individually at {formatCentsUSD(bundleConfig.soloPriceCents)}
                  </p>
                )}
              </div>

              <p className="text-sm sm:text-base text-[#C9BDD9] leading-relaxed">
                {product.fullDescription}
              </p>

              {/* Selectable Bundle Pricing & Action Module (Duo Glow Default) */}
              <div className="p-5 sm:p-6 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-5">
                <BundleSelector
                  product={product}
                  selectedQuantity={quantity}
                  onQuantityChange={setQuantity}
                  thumbnailUrl={gallery[0]}
                />

                <div className="grid grid-cols-1 gap-3">
                  <a
                    href="#product-waitlist"
                    className="w-full h-12 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] hover:opacity-95 text-white text-sm font-medium inline-flex items-center justify-center transition-opacity shadow-[0_0_24px_rgba(150,113,199,0.32)]"
                  >
                    Join the Waitlist
                  </a>
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="w-full h-12 rounded-xl border border-[#C9BDD9]/25 hover:border-[#C9BDD9]/50 bg-[#080611] hover:bg-[#191233] text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    Add {quantity <= 3 ? selectedPricing.activeTierLabel : `${quantity} Projectors`}{' '}
                    to Cart · {formatCentsUSD(selectedPricing.finalTotalCents)}
                  </button>
                </div>

                <div className="flex items-start gap-2.5 pt-1 text-xs text-[#C9BDD9]/85 leading-relaxed">
                  <Lock className="w-3.5 h-3.5 text-[#9671C7] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Live checkout is disabled during pre-launch. Join our waitlist to be notified
                    when orders open.
                  </span>
                </div>
              </div>

              {/* Specifications Table (No SKU, Pending Confirmation Clearly Marked) */}
              <div className="rounded-2xl bg-[#100B21]/70 border border-[#C9BDD9]/12 p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-white">Specifications</h2>
                  <span className="text-xs text-[#E8C6F5]/85">Pending final verification</span>
                </div>
                <dl className="divide-y divide-[#C9BDD9]/10 text-sm">
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                    <dt className="text-[#C9BDD9]">Product</dt>
                    <dd className="text-white sm:text-right">Galaxy Starry Sky LED Projector</dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                    <dt className="text-[#C9BDD9]">Power Source</dt>
                    <dd className="text-white sm:text-right">{product.powerSource}</dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                    <dt className="text-[#C9BDD9]">Approximate Dimensions</dt>
                    <dd className="text-white sm:text-right tabular-nums">
                      {product.dimensions} (Pending Confirmation)
                    </dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                    <dt className="text-[#C9BDD9]">Approximate Weight</dt>
                    <dd className="text-white sm:text-right tabular-nums">
                      {product.weight} (Pending Confirmation)
                    </dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                    <dt className="text-[#C9BDD9]">USB Cable Length</dt>
                    <dd className="text-white sm:text-right tabular-nums">
                      {product.cableLength} (Pending Confirmation)
                    </dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                    <dt className="text-[#C9BDD9]">Lighting Modes & Controls</dt>
                    <dd className="text-[#E8C6F5] sm:text-right">Pending Confirmation</dd>
                  </div>
                </dl>
              </div>

              {/* Shipping & Return Summaries */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-[#100B21]/70 border border-[#C9BDD9]/12 space-y-2">
                  <div className="flex items-center gap-2 text-white text-sm font-medium">
                    <Truck className="w-4 h-4 text-[#9671C7]" aria-hidden="true" />
                    <span>Shipping Information</span>
                  </div>
                  <p className="text-xs text-[#C9BDD9] leading-relaxed">{settings.shippingNotice}</p>
                </div>

                <div className="p-5 rounded-xl bg-[#100B21]/70 border border-[#C9BDD9]/12 space-y-2">
                  <div className="flex items-center gap-2 text-white text-sm font-medium">
                    <RotateCcw className="w-4 h-4 text-[#9671C7]" aria-hidden="true" />
                    <span>Return Information</span>
                  </div>
                  <p className="text-xs text-[#C9BDD9] leading-relaxed">
                    Draft policy: straightforward return support for damaged or defective arrivals,
                    subject to pre-launch confirmation.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Waitlist Section */}
          <section
            id="product-waitlist"
            className="scroll-mt-28 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 p-6 sm:p-10 space-y-6"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                  Be First to Know When Orders Open
                </h2>
                <p className="text-sm text-[#C9BDD9]">
                  Join the waitlist for verified launch timing and initial US stock availability.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-xs text-[#E8C6F5]">
                <ShieldCheck className="w-4 h-4 text-[#9671C7]" aria-hidden="true" />
                <span>No payment collected until launch</span>
              </div>
            </div>
            <WaitlistForm source="product_page" />
          </section>

          {/* Product FAQs */}
          <section className="max-w-4xl space-y-8">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Product Questions & Answers
            </h2>
            <FaqAccordion items={PRODUCT_FAQS} />
          </section>
        </div>
      </div>

      {/* Image Zoom Lightbox with Prev/Next */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product image"
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoomed image"
            className="absolute top-5 right-5 p-3 rounded-full bg-[#100B21] border border-[#C9BDD9]/25 text-white hover:bg-[#191233] cursor-pointer z-10"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous zoomed image"
            className="absolute left-4 sm:left-6 p-3 rounded-full bg-[#100B21]/90 border border-[#C9BDD9]/25 text-white hover:bg-[#191233] cursor-pointer z-10"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="max-w-5xl w-full max-h-[85vh] rounded-2xl overflow-hidden border border-[#C9BDD9]/20 bg-[#080611]">
            <ResilientImage
              src={activeImage}
              alt={`${product.name} zoomed view ${activeIndex + 1}`}
              sizes="100vw"
              className="w-full h-full max-h-[85vh] object-contain"
            />
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next zoomed image"
            className="absolute right-4 sm:right-6 p-3 rounded-full bg-[#100B21]/90 border border-[#C9BDD9]/25 text-white hover:bg-[#191233] cursor-pointer z-10"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Compact Sticky Mobile Shopping Bar (under 15% viewport height) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#080611]/95 backdrop-blur-md border-t border-[#C9BDD9]/15 px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-white truncate">
            {quantity <= 3 ? selectedPricing.activeTierLabel : `${quantity} Projectors`}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#E8C6F5] tabular-nums truncate">
            {formatCentsUSD(selectedPricing.finalTotalCents)} USD
          </p>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href="#product-waitlist"
            className="px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-lg bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-[11px] sm:text-xs font-medium whitespace-nowrap"
          >
            Join Waitlist
          </a>
          <button
            type="button"
            onClick={handleAddToCart}
            className="px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-lg border border-[#C9BDD9]/25 bg-[#100B21] text-white text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </>
  );
}
