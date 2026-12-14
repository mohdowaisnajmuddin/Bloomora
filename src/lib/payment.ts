import {
  validateCheckoutBundleRequest,
  type BundlePricingConfig,
  type OptimalPricingResult,
} from './pricing';

/**
 * Payment Gateway Integration Architecture (Pre-Launch Stub)
 *
 * Intentionally keeps all live card processing disabled during Bloomora pre-launch.
 * Prepares trusted integer-cent bundle validation before calling any future
 * backend checkout session endpoint.
 */

export interface PaymentGatewayCapability {
  provider: 'stripe_pending';
  liveCheckoutEnabled: boolean;
  supportedCurrency: 'USD';
  reason: string;
}

export function getPaymentCapability(checkoutEnabledFromSettings: boolean): PaymentGatewayCapability {
  const liveReady = false && checkoutEnabledFromSettings;
  return {
    provider: 'stripe_pending',
    liveCheckoutEnabled: liveReady,
    supportedCurrency: 'USD',
    reason: 'GalaxyGlow is coming soon. Join our waitlist to be notified when orders open.',
  };
}

export async function createPendingCheckoutSession(params: {
  quantity: number;
  clientTotalCents: number;
  authoritativeConfig: BundlePricingConfig;
}): Promise<{ verifiedPricing: OptimalPricingResult }> {
  const validation = validateCheckoutBundleRequest(params);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid checkout bundle pricing.');
  }

  throw new Error(
    'Live checkout is disabled during pre-launch. Join the waitlist to be notified when orders open.'
  );
}
