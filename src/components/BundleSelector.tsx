import { Check, Minus, Plus } from 'lucide-react';
import { useId } from 'react';
import {
  calculateOptimalBundlePricing,
  formatCentsUSD,
  getBundleTiers,
  getProductBundlePricing,
  type BundleTierId,
} from '../lib/pricing';
import type { ProductData } from '../types';
import { ResilientImage } from './ResilientImage';

interface BundleSelectorProps {
  product: ProductData;
  selectedQuantity: number;
  onQuantityChange: (quantity: number) => void;
  thumbnailUrl?: string;
}

export function BundleSelector({
  product,
  selectedQuantity,
  onQuantityChange,
  thumbnailUrl,
}: BundleSelectorProps) {
  const radioGroupName = useId();
  const pricingConfig = getProductBundlePricing(product);
  const tiers = getBundleTiers(pricingConfig);
  const optimal = calculateOptimalBundlePricing(selectedQuantity, pricingConfig);

  const activeTierId: BundleTierId | null =
    selectedQuantity === 1
      ? 'solo'
      : selectedQuantity === 2
      ? 'duo'
      : selectedQuantity === 3
      ? 'trio'
      : null;

  const thumb = thumbnailUrl || product.images[0] || '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-white">Select Planned Launch Bundle</span>
        <span className="text-xs text-[#C9BDD9]/80">
          {selectedQuantity > 3
            ? 'Lowest multi-bundle rate applied'
            : 'Pre-launch bundle pricing'}
        </span>
      </div>

      <fieldset className="space-y-2.5" aria-label="GalaxyGlow purchase bundle options">
        <legend className="sr-only">Choose a GalaxyGlow bundle option</legend>
        {tiers.map((tier) => {
          const isSelected = activeTierId === tier.id;
          return (
            <label
              key={tier.id}
              className={`relative flex items-center gap-2.5 sm:gap-4 p-3 sm:p-4 rounded-2xl border transition-all duration-150 cursor-pointer select-none ${
                isSelected
                  ? 'bg-[#17102E] border-[#9671C7] ring-1 ring-[#9671C7]/60 shadow-[0_0_24px_rgba(150,113,199,0.16)]'
                  : 'bg-[#080611]/90 border-[#C9BDD9]/15 hover:border-[#C9BDD9]/40'
              }`}
            >
              <input
                type="radio"
                name={radioGroupName}
                value={tier.id}
                checked={isSelected}
                onChange={() => onQuantityChange(tier.quantity)}
                className="sr-only"
              />

              {/* Custom Radio Indicator */}
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? 'border-[#9671C7] bg-gradient-to-br from-[#9671C7] to-[#4169E1] text-white'
                    : 'border-[#C9BDD9]/35 bg-[#100B21]'
                }`}
              >
                {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
              </span>

              {/* Product Thumbnail */}
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-[#100B21] border border-[#C9BDD9]/15 shrink-0">
                <ResilientImage
                  src={thumb}
                  alt={`${product.name} — ${tier.name}`}
                  sizes="96px"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Bundle Title, Quantity & Savings */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <span className="font-display text-sm sm:text-base font-semibold text-white">
                    {tier.name}
                  </span>
                  {tier.badge && (
                    <span
                      className={`text-xs font-medium tracking-wide ${
                        tier.id === 'duo' ? 'text-[#E8C6F5]' : 'text-[#93B4FF]'
                      }`}
                    >
                      · {tier.badge}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#C9BDD9]">
                  <span className="tabular-nums font-medium text-white/90">
                    {tier.quantity} {tier.quantity === 1 ? 'Projector' : 'Projectors'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{tier.description}</span>
                </div>
              </div>

              {/* Price & Savings Column */}
              <div className="text-right shrink-0 space-y-0.5">
                <p className="text-sm sm:text-lg font-semibold text-white tabular-nums">
                  {formatCentsUSD(tier.priceCents)}
                </p>
                {tier.savingsCents > 0 ? (
                  <div className="space-y-0.5">
                    <p className="text-xs text-[#C9BDD9]/65 line-through tabular-nums">
                      {formatCentsUSD(tier.regularPriceCents)}
                    </p>
                    <p className="text-xs font-medium text-[#E8C6F5] tabular-nums">
                      Save {formatCentsUSD(tier.savingsCents)}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#C9BDD9]/70">Standard rate</p>
                )}
              </div>
            </label>
          );
        })}
      </fieldset>

      {/* Quantity Adjuster & Optimal Bundle Summary */}
      <div className="rounded-xl bg-[#080611]/90 border border-[#C9BDD9]/15 p-4 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-white">
              Quantity ({selectedQuantity} {selectedQuantity === 1 ? 'unit' : 'units'})
            </p>
            <p className="text-xs text-[#C9BDD9]/80">
              {selectedQuantity > 3
                ? `Auto-combined: ${optimal.breakdownSummary}`
                : optimal.activeTierLabel}
            </p>
          </div>

          <div className="inline-flex items-center rounded-xl border border-[#C9BDD9]/20 bg-[#100B21] shrink-0">
            <button
              type="button"
              onClick={() => onQuantityChange(Math.max(1, selectedQuantity - 1))}
              aria-label="Decrease bundle quantity"
              className="w-10 h-10 flex items-center justify-center text-[#C9BDD9] hover:text-white cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center text-sm font-semibold text-white tabular-nums">
              {selectedQuantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantityChange(Math.min(20, selectedQuantity + 1))}
              aria-label="Increase bundle quantity"
              className="w-10 h-10 flex items-center justify-center text-[#C9BDD9] hover:text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#C9BDD9]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-[#C9BDD9]">
            Planned Total:{' '}
            <span className="text-sm font-semibold text-white tabular-nums">
              {formatCentsUSD(optimal.finalTotalCents)} USD
            </span>
            {optimal.savingsCents > 0 && (
              <span className="ml-2 line-through text-[#C9BDD9]/60 tabular-nums">
                {formatCentsUSD(optimal.regularTotalCents)}
              </span>
            )}
          </div>

          {optimal.savingsCents > 0 && (
            <span className="font-medium text-[#E8C6F5] tabular-nums">
              You save {formatCentsUSD(optimal.savingsCents)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
