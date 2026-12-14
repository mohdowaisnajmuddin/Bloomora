import type { ProductData } from '../types';

export type BundleTierId = 'solo' | 'duo' | 'trio';

export interface BundlePricingConfig {
  soloPriceCents: number;
  duoPriceCents: number;
  trioPriceCents: number;
}

export interface BundleTier {
  id: BundleTierId;
  name: string;
  quantity: 1 | 2 | 3;
  priceCents: number;
  regularPriceCents: number;
  savingsCents: number;
  description: string;
  badge?: string;
  isDefault?: boolean;
}

export interface BundleAllocation {
  trioCount: number;
  duoCount: number;
  soloCount: number;
}

export interface OptimalPricingResult {
  quantity: number;
  regularTotalCents: number;
  finalTotalCents: number;
  savingsCents: number;
  effectiveUnitCents: number;
  allocation: BundleAllocation;
  breakdownSummary: string;
  activeTierLabel: string;
}

export const DEFAULT_BUNDLE_CENTS: BundlePricingConfig = {
  soloPriceCents: 2150,
  duoPriceCents: 3999,
  trioPriceCents: 5499,
};

export function sanitizeCents(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num);
}

export function getProductBundlePricing(product: Partial<ProductData>): BundlePricingConfig {
  const soloFallback =
    typeof product.price === 'number' && Number.isFinite(product.price) && product.price >= 0
      ? Math.round(product.price * 100)
      : DEFAULT_BUNDLE_CENTS.soloPriceCents;

  return {
    soloPriceCents: sanitizeCents(product.soloPriceCents, soloFallback),
    duoPriceCents: sanitizeCents(product.duoPriceCents, DEFAULT_BUNDLE_CENTS.duoPriceCents),
    trioPriceCents: sanitizeCents(product.trioPriceCents, DEFAULT_BUNDLE_CENTS.trioPriceCents),
  };
}

export function getBundleTiers(config: BundlePricingConfig): BundleTier[] {
  const soloCents = sanitizeCents(config.soloPriceCents, DEFAULT_BUNDLE_CENTS.soloPriceCents);
  const duoCents = sanitizeCents(config.duoPriceCents, DEFAULT_BUNDLE_CENTS.duoPriceCents);
  const trioCents = sanitizeCents(config.trioPriceCents, DEFAULT_BUNDLE_CENTS.trioPriceCents);

  const duoRegular = soloCents * 2;
  const trioRegular = soloCents * 3;

  return [
    {
      id: 'solo',
      name: 'Solo Glow',
      quantity: 1,
      priceCents: soloCents,
      regularPriceCents: soloCents,
      savingsCents: 0,
      description: 'Perfect for your personal space.',
    },
    {
      id: 'duo',
      name: 'Duo Glow',
      quantity: 2,
      priceCents: duoCents,
      regularPriceCents: duoRegular,
      savingsCents: Math.max(0, duoRegular - duoCents),
      description: '2 GalaxyGlow projectors for two rooms or effortless gifting.',
      badge: 'Recommended Bundle',
      isDefault: true,
    },
    {
      id: 'trio',
      name: 'Galaxy Trio',
      quantity: 3,
      priceCents: trioCents,
      regularPriceCents: trioRegular,
      savingsCents: Math.max(0, trioRegular - trioCents),
      description: '3 GalaxyGlow projectors for multi-room nights and celebrations.',
      badge: 'Best Value',
    },
  ];
}

/**
 * Computes the lowest integer-cent total for any quantity Q >= 0 using
 * available Solo (1), Duo (2), and Trio (3) bundles.
 * Prevents double discounting by always pricing from normalized unit quantity.
 */
export function calculateOptimalBundlePricing(
  rawQuantity: number,
  config: BundlePricingConfig
): OptimalPricingResult {
  const quantity = Number.isFinite(rawQuantity)
    ? Math.max(0, Math.min(500, Math.floor(rawQuantity)))
    : 0;

  const soloCents = sanitizeCents(config.soloPriceCents, DEFAULT_BUNDLE_CENTS.soloPriceCents);
  const duoCents = sanitizeCents(config.duoPriceCents, DEFAULT_BUNDLE_CENTS.duoPriceCents);
  const trioCents = sanitizeCents(config.trioPriceCents, DEFAULT_BUNDLE_CENTS.trioPriceCents);

  if (quantity === 0) {
    return {
      quantity: 0,
      regularTotalCents: 0,
      finalTotalCents: 0,
      savingsCents: 0,
      effectiveUnitCents: soloCents,
      allocation: { trioCount: 0, duoCount: 0, soloCount: 0 },
      breakdownSummary: 'No items selected',
      activeTierLabel: 'Solo Glow',
    };
  }

  const dp = new Array<number>(quantity + 1).fill(Number.MAX_SAFE_INTEGER);
  const choice = new Array<1 | 2 | 3>(quantity + 1).fill(1);
  dp[0] = 0;

  for (let i = 1; i <= quantity; i += 1) {
    if (dp[i - 1] + soloCents < dp[i]) {
      dp[i] = dp[i - 1] + soloCents;
      choice[i] = 1;
    }
    if (i >= 2 && dp[i - 2] + duoCents < dp[i]) {
      dp[i] = dp[i - 2] + duoCents;
      choice[i] = 2;
    }
    if (i >= 3 && dp[i - 3] + trioCents < dp[i]) {
      dp[i] = dp[i - 3] + trioCents;
      choice[i] = 3;
    }
  }

  let rem = quantity;
  let trioCount = 0;
  let duoCount = 0;
  let soloCount = 0;

  while (rem > 0) {
    const step = choice[rem];
    if (step === 3) trioCount += 1;
    else if (step === 2) duoCount += 1;
    else soloCount += 1;
    rem -= step;
  }

  const finalTotalCents = dp[quantity];
  const regularTotalCents = soloCents * quantity;
  const savingsCents = Math.max(0, regularTotalCents - finalTotalCents);
  const effectiveUnitCents = Math.round(finalTotalCents / quantity);

  const parts: string[] = [];
  if (trioCount > 0) parts.push(`${trioCount} × Galaxy Trio`);
  if (duoCount > 0) parts.push(`${duoCount} × Duo Glow`);
  if (soloCount > 0) parts.push(`${soloCount} × Solo Glow`);

  const breakdownSummary = parts.join(' + ');
  let activeTierLabel = 'Custom Bundle Mix';
  if (quantity === 1) activeTierLabel = 'Solo Glow';
  else if (quantity === 2 && duoCount === 1) activeTierLabel = 'Duo Glow';
  else if (quantity === 3 && trioCount === 1) activeTierLabel = 'Galaxy Trio';
  else if (trioCount > 0 || duoCount > 0) activeTierLabel = breakdownSummary;

  return {
    quantity,
    regularTotalCents,
    finalTotalCents,
    savingsCents,
    effectiveUnitCents,
    allocation: { trioCount, duoCount, soloCount },
    breakdownSummary,
    activeTierLabel,
  };
}

export function formatCentsUSD(cents: number): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeCents / 100);
}

export function dollarsToCents(dollars: number): number {
  if (!Number.isFinite(dollars) || dollars < 0) return 0;
  return Math.round(dollars * 100);
}

export function centsToDollarsString(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  return (safe / 100).toFixed(2);
}

export interface VerifiedCheckoutValidationResult {
  valid: boolean;
  error?: string;
  authoritativePricing: OptimalPricingResult;
}

/**
 * Authoritative client/backend pre-checkout price & quantity verification.
 * Ensures submitted client totals exactly match server-computed integer cents
 * and prevents double discount manipulation.
 */
export function validateCheckoutBundleRequest(params: {
  quantity: number;
  clientTotalCents: number;
  authoritativeConfig: BundlePricingConfig;
}): VerifiedCheckoutValidationResult {
  const { quantity, clientTotalCents, authoritativeConfig } = params;

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return {
      valid: false,
      error: 'Order quantity must be a whole number between 1 and 100.',
      authoritativePricing: calculateOptimalBundlePricing(0, authoritativeConfig),
    };
  }

  const authoritativePricing = calculateOptimalBundlePricing(quantity, authoritativeConfig);

  if (!Number.isInteger(clientTotalCents) || clientTotalCents !== authoritativePricing.finalTotalCents) {
    return {
      valid: false,
      error: 'Submitted total did not match authoritative bundle pricing.',
      authoritativePricing,
    };
  }

  return {
    valid: true,
    authoritativePricing,
  };
}
