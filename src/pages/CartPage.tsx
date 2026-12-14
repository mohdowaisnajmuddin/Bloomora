import { Lock, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { ResilientImage } from '../components/ResilientImage';
import { WaitlistForm } from '../components/WaitlistForm';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { getPaymentCapability } from '../lib/payment';
import { formatCentsUSD } from '../lib/pricing';

export function CartPage() {
  const {
    items,
    totalItems,
    subtotalCents,
    regularTotalCents,
    savingsCents,
    pricingBreakdown,
    bundleConfig,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { settings } = useStore();
  const paymentCapability = getPaymentCapability(settings.checkoutEnabled);

  return (
    <>
      <PageMeta
        title="Shopping Cart | Bloomora"
        description="Review your Bloomora GalaxyGlow bundle selection and join the pre-launch waitlist."
      />

      <div className="bg-[#080611] min-h-screen py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#C9BDD9]/12 pb-6">
            <div className="space-y-1.5">
              <p className="text-xs text-[#E8C6F5] tracking-wide">Pre-Launch Bag</p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Shopping Cart ({totalItems})
              </h1>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-[#C9BDD9] hover:text-white underline underline-offset-4 self-start sm:self-auto cursor-pointer"
              >
                Clear Cart
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 p-12 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#080611] border border-[#C9BDD9]/15 flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-[#9671C7]" aria-hidden="true" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="font-display text-2xl font-semibold text-white">
                  Your shopping cart is empty
                </h2>
                <p className="text-sm text-[#C9BDD9]">
                  Explore Bloomora GalaxyGlow bundles to preview your planned launch total ahead of
                  our United States release.
                </p>
              </div>
              <Link
                to="/product/galaxyglow"
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-sm font-medium"
              >
                Discover GalaxyGlow
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Line Items */}
              <div className="lg:col-span-7 space-y-4">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex flex-col sm:flex-row gap-5 p-5 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12"
                  >
                    <div className="w-full sm:w-28 h-28 rounded-xl overflow-hidden bg-[#080611] shrink-0">
                      <ResilientImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 flex flex-col justify-between gap-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <Link
                            to="/product/galaxyglow"
                            className="font-display text-lg font-semibold text-white hover:text-[#E8C6F5] transition-colors"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-[#E8C6F5]">
                            Bundle applied: {pricingBreakdown.breakdownSummary}
                          </p>
                          <p className="text-xs text-[#C9BDD9] tabular-nums">
                            Standard {formatCentsUSD(bundleConfig.soloPriceCents)} USD each · USB
                            Powered
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="p-2 rounded-lg text-[#C9BDD9]/75 hover:text-white hover:bg-[#080611] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center rounded-xl border border-[#C9BDD9]/20 bg-[#080611]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-2.5 text-[#C9BDD9] hover:text-white cursor-pointer"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="px-4 text-sm font-medium text-white tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-2.5 text-[#C9BDD9] hover:text-white cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-right">
                          <p className="text-base font-semibold text-white tabular-nums">
                            {formatCentsUSD(subtotalCents)}
                          </p>
                          {savingsCents > 0 && (
                            <p className="text-xs text-[#C9BDD9]/65 line-through tabular-nums">
                              {formatCentsUSD(regularTotalCents)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Summary & Pre-Launch Notice */}
              <div className="lg:col-span-5 space-y-6">
                <div className="p-6 sm:p-7 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-5">
                  <h2 className="font-display text-xl font-semibold text-white">Order Summary</h2>

                  <dl className="space-y-3 text-sm border-b border-[#C9BDD9]/12 pb-4">
                    <div className="flex justify-between">
                      <dt className="text-[#C9BDD9]">
                        Regular Combined ({totalItems} {totalItems === 1 ? 'unit' : 'units'})
                      </dt>
                      <dd className="text-white font-medium tabular-nums">
                        {formatCentsUSD(regularTotalCents)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#C9BDD9]">Bundle Configuration</dt>
                      <dd className="text-[#E8C6F5] text-right">
                        {pricingBreakdown.breakdownSummary}
                      </dd>
                    </div>
                    {savingsCents > 0 && (
                      <div className="flex justify-between">
                        <dt className="text-[#E8C6F5]">Bundle Savings</dt>
                        <dd className="text-[#E8C6F5] font-medium tabular-nums">
                          −{formatCentsUSD(savingsCents)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-[#C9BDD9]">Estimated Shipping</dt>
                      <dd className="text-[#C9BDD9]">Confirmed at launch</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#C9BDD9]">Currency</dt>
                      <dd className="text-white font-mono-tabular">USD</dd>
                    </div>
                  </dl>

                  <div className="flex items-center justify-between">
                    <span className="text-base font-medium text-white">Planned Launch Total</span>
                    <span className="text-2xl font-semibold text-white tabular-nums">
                      {formatCentsUSD(subtotalCents)}
                    </span>
                  </div>

                  {/* Pre-Launch Checkout Gate */}
                  <div className="p-4 rounded-xl bg-[#080611] border border-[#9671C7]/35 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#E8C6F5]">
                      <Lock className="w-3.5 h-3.5 text-[#9671C7]" aria-hidden="true" />
                      <span>Pre-Launch Checkout Hold</span>
                    </div>
                    <p className="text-xs text-[#C9BDD9] leading-relaxed">
                      {paymentCapability.reason}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="w-full h-12 rounded-xl bg-[#080611] border border-[#C9BDD9]/15 text-[#C9BDD9]/50 text-sm font-medium cursor-not-allowed"
                  >
                    Checkout Unavailable (Pre-Launch)
                  </button>
                </div>

                {/* Waitlist Registration Inside Cart */}
                <div className="p-6 rounded-2xl bg-[#100B21]/80 border border-[#C9BDD9]/12 space-y-4">
                  <h3 className="font-display text-lg font-semibold text-white">
                    Get Notified When Orders Open
                  </h3>
                  <WaitlistForm source="cart" compact />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
