import {
  calculateOptimalBundlePricing,
  getBundleTiers,
  type BundlePricingConfig,
} from './pricing';

export interface ProfitCalculatorInput {
  quantity: number;
  revenueCents: number;
  unitProductCostCents: number;
  shippingCostCents: number;
  paymentFeeBps: number; // e.g., 290 = 2.90%
  paymentFixedFeeCents: number; // e.g., 30 = $0.30
  refundReserveBps: number; // e.g., 300 = 3.00%
  packagingCostCents: number;
}

export interface ProfitCalculatorResult {
  quantity: number;
  revenueCents: number;
  productCostCents: number;
  shippingCostCents: number;
  paymentFeeCents: number;
  refundReserveCents: number;
  packagingCostCents: number;
  totalCostsAndReservesCents: number;
  netContributionCents: number;
  marginPercent: number;
  isProfitable: boolean;
}

export function percentToBps(percent: number): number {
  if (!Number.isFinite(percent) || percent < 0) return 0;
  return Math.min(10000, Math.round(percent * 100));
}

export function calculateOrderContributionCents(
  input: ProfitCalculatorInput
): ProfitCalculatorResult {
  const quantity = Math.max(1, Math.min(500, Math.round(input.quantity || 1)));
  const revenueCents = Math.max(0, Math.round(input.revenueCents || 0));
  const unitProductCostCents = Math.max(0, Math.round(input.unitProductCostCents || 0));
  const shippingCostCents = Math.max(0, Math.round(input.shippingCostCents || 0));
  const paymentFeeBps = Math.max(0, Math.min(10000, Math.round(input.paymentFeeBps || 0)));
  const paymentFixedFeeCents =
    revenueCents > 0 ? Math.max(0, Math.round(input.paymentFixedFeeCents || 0)) : 0;
  const refundReserveBps = Math.max(0, Math.min(10000, Math.round(input.refundReserveBps || 0)));
  const packagingCostCents = Math.max(0, Math.round(input.packagingCostCents || 0));

  const productCostCents = unitProductCostCents * quantity;
  const paymentFeeCents =
    revenueCents > 0 ? Math.round((revenueCents * paymentFeeBps) / 10000) + paymentFixedFeeCents : 0;
  const refundReserveCents =
    revenueCents > 0 ? Math.round((revenueCents * refundReserveBps) / 10000) : 0;

  const totalCostsAndReservesCents =
    productCostCents +
    shippingCostCents +
    paymentFeeCents +
    refundReserveCents +
    packagingCostCents;

  const netContributionCents = revenueCents - totalCostsAndReservesCents;
  const marginPercent =
    revenueCents > 0 ? Number(((netContributionCents / revenueCents) * 100).toFixed(1)) : 0;

  return {
    quantity,
    revenueCents,
    productCostCents,
    shippingCostCents,
    paymentFeeCents,
    refundReserveCents,
    packagingCostCents,
    totalCostsAndReservesCents,
    netContributionCents,
    marginPercent,
    isProfitable: netContributionCents > 0,
  };
}

export interface BundleEconomicsRow {
  tierId: 'solo' | 'duo' | 'trio';
  name: string;
  quantity: 1 | 2 | 3;
  result: ProfitCalculatorResult;
}

export function compareBundleEconomics(params: {
  bundleConfig: BundlePricingConfig;
  unitProductCostCents: number;
  shippingCostPerOrderCents: number;
  paymentFeeBps: number;
  paymentFixedFeeCents: number;
  refundReserveBps: number;
  packagingCostCents: number;
}): BundleEconomicsRow[] {
  const tiers = getBundleTiers(params.bundleConfig);
  return tiers.map((tier) => {
    const optimal = calculateOptimalBundlePricing(tier.quantity, params.bundleConfig);
    return {
      tierId: tier.id,
      name: tier.name,
      quantity: tier.quantity,
      result: calculateOrderContributionCents({
        quantity: tier.quantity,
        revenueCents: optimal.finalTotalCents,
        unitProductCostCents: params.unitProductCostCents,
        shippingCostCents: params.shippingCostPerOrderCents,
        paymentFeeBps: params.paymentFeeBps,
        paymentFixedFeeCents: params.paymentFixedFeeCents,
        refundReserveBps: params.refundReserveBps,
        packagingCostCents: params.packagingCostCents,
      }),
    };
  });
}
