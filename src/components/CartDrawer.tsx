import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatCentsUSD } from '../lib/pricing';
import { ResilientImage } from './ResilientImage';

export function CartDrawer() {
  const {
    items,
    totalItems,
    subtotalCents,
    regularTotalCents,
    savingsCents,
    pricingBreakdown,
    bundleConfig,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-md bg-[#080611] border-l border-[#C9BDD9]/15 flex flex-col h-full shadow-2xl">
        <div className="px-6 py-5 border-b border-[#C9BDD9]/12 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#E8C6F5]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-white">
              Your Cart ({totalItems})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
            className="p-2 rounded-lg text-[#C9BDD9] hover:text-white hover:bg-[#100B21] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#100B21] border border-[#C9BDD9]/15 flex items-center justify-center">
                <ShoppingBag className="w-6 h-6 text-[#9671C7]" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-medium text-white">Your cart is empty</p>
                <p className="text-sm text-[#C9BDD9]">
                  Explore Bloomora GalaxyGlow bundles to preview your selection ahead of launch.
                </p>
              </div>
              <Link
                to="/product/galaxyglow"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#9671C7] hover:bg-[#825cb8] text-white text-sm font-medium transition-colors"
              >
                Discover GalaxyGlow
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 p-4 rounded-xl bg-[#100B21] border border-[#C9BDD9]/12"
              >
                <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#080611]">
                  <ResilientImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="text-sm font-medium text-white truncate">{item.name}</h3>
                      <p className="text-xs text-[#E8C6F5] truncate">
                        {pricingBreakdown.breakdownSummary}
                      </p>
                      <p className="text-xs text-[#C9BDD9] tabular-nums">
                        Standard {formatCentsUSD(bundleConfig.soloPriceCents)} USD each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 text-[#C9BDD9]/70 hover:text-white transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="inline-flex items-center rounded-lg border border-[#C9BDD9]/20 bg-[#080611]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-2 text-[#C9BDD9] hover:text-white cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-medium text-white tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-2 text-[#C9BDD9] hover:text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-white tabular-nums">
                        {formatCentsUSD(subtotalCents)}
                      </span>
                      {savingsCents > 0 && (
                        <p className="text-[11px] text-[#C9BDD9]/65 line-through tabular-nums">
                          {formatCentsUSD(regularTotalCents)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-[#C9BDD9]/12 bg-[#100B21]/70 space-y-4">
          {totalItems > 0 && (
            <div className="space-y-1.5 text-xs border-b border-[#C9BDD9]/10 pb-3">
              <div className="flex items-center justify-between text-[#C9BDD9]">
                <span>Regular Combined Price</span>
                <span className="tabular-nums">{formatCentsUSD(regularTotalCents)}</span>
              </div>
              {savingsCents > 0 && (
                <div className="flex items-center justify-between text-[#E8C6F5]">
                  <span>Bundle Savings ({pricingBreakdown.breakdownSummary})</span>
                  <span className="tabular-nums font-medium">−{formatCentsUSD(savingsCents)}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-sm text-[#C9BDD9]">Planned Subtotal (USD)</span>
            <span className="text-lg font-semibold text-white tabular-nums">
              {formatCentsUSD(subtotalCents)}
            </span>
          </div>

          <div className="rounded-xl bg-[#080611] border border-[#9671C7]/30 p-3.5 text-xs text-[#E8C6F5] leading-relaxed">
            GalaxyGlow is coming soon. Join our waitlist to be notified when orders open.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/cart"
              onClick={closeDrawer}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-[#C9BDD9]/25 hover:border-[#C9BDD9]/50 text-white text-sm font-medium transition-colors"
            >
              View Cart
            </Link>
            <Link
              to="/#waitlist"
              onClick={closeDrawer}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#9671C7] to-[#4169E1] hover:opacity-95 text-white text-sm font-medium transition-opacity"
            >
              Join Waitlist
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
