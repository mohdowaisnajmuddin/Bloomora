import assert from 'node:assert/strict';
import { parseStoredCart } from './cartStorage';
import {
  calculateOptimalBundlePricing,
  DEFAULT_BUNDLE_CENTS,
  formatCentsUSD,
  getBundleTiers,
  validateCheckoutBundleRequest,
} from './pricing';
import {
  calculateOrderContributionCents,
  compareBundleEconomics,
  percentToBps,
} from './profit';

function runPricingTests() {
  // 1. Verify exact default tier prices & savings
  const tiers = getBundleTiers(DEFAULT_BUNDLE_CENTS);
  assert.equal(tiers.length, 3);
  assert.equal(tiers[0].id, 'solo');
  assert.equal(tiers[0].priceCents, 2150);
  assert.equal(tiers[0].savingsCents, 0);

  assert.equal(tiers[1].id, 'duo');
  assert.equal(tiers[1].priceCents, 3999);
  assert.equal(tiers[1].regularPriceCents, 4300);
  assert.equal(tiers[1].savingsCents, 301);
  assert.equal(tiers[1].isDefault, true);

  assert.equal(tiers[2].id, 'trio');
  assert.equal(tiers[2].priceCents, 5499);
  assert.equal(tiers[2].regularPriceCents, 6450);
  assert.equal(tiers[2].savingsCents, 951);

  // 2. Verify quantities 0..10 optimal DP combinations
  const q0 = calculateOptimalBundlePricing(0, DEFAULT_BUNDLE_CENTS);
  assert.equal(q0.finalTotalCents, 0);

  const q1 = calculateOptimalBundlePricing(1, DEFAULT_BUNDLE_CENTS);
  assert.equal(q1.finalTotalCents, 2150);
  assert.equal(q1.savingsCents, 0);

  const q2 = calculateOptimalBundlePricing(2, DEFAULT_BUNDLE_CENTS);
  assert.equal(q2.finalTotalCents, 3999);
  assert.equal(q2.savingsCents, 301);
  assert.deepEqual(q2.allocation, { trioCount: 0, duoCount: 1, soloCount: 0 });

  const q3 = calculateOptimalBundlePricing(3, DEFAULT_BUNDLE_CENTS);
  assert.equal(q3.finalTotalCents, 5499);
  assert.equal(q3.savingsCents, 951);
  assert.deepEqual(q3.allocation, { trioCount: 1, duoCount: 0, soloCount: 0 });

  // 4 units = 1 Trio ($54.99) + 1 Solo ($21.50) = $76.49
  const q4 = calculateOptimalBundlePricing(4, DEFAULT_BUNDLE_CENTS);
  assert.equal(q4.finalTotalCents, 7649);
  assert.equal(q4.regularTotalCents, 8600);
  assert.equal(q4.savingsCents, 951);
  assert.deepEqual(q4.allocation, { trioCount: 1, duoCount: 0, soloCount: 1 });

  // 5 units = 1 Trio ($54.99) + 1 Duo ($39.99) = $94.98
  const q5 = calculateOptimalBundlePricing(5, DEFAULT_BUNDLE_CENTS);
  assert.equal(q5.finalTotalCents, 9498);
  assert.equal(q5.regularTotalCents, 10750);
  assert.equal(q5.savingsCents, 1252);
  assert.deepEqual(q5.allocation, { trioCount: 1, duoCount: 1, soloCount: 0 });

  // 6 units = 2 Trio ($109.98)
  const q6 = calculateOptimalBundlePricing(6, DEFAULT_BUNDLE_CENTS);
  assert.equal(q6.finalTotalCents, 10998);
  assert.equal(q6.regularTotalCents, 12900);
  assert.equal(q6.savingsCents, 1902);
  assert.deepEqual(q6.allocation, { trioCount: 2, duoCount: 0, soloCount: 0 });

  // 10 units = 3 Trio ($164.97) + 1 Solo ($21.50) = $186.47
  const q10 = calculateOptimalBundlePricing(10, DEFAULT_BUNDLE_CENTS);
  assert.equal(q10.finalTotalCents, 18647);
  assert.equal(q10.regularTotalCents, 21500);
  assert.equal(q10.savingsCents, 2853);
  assert.deepEqual(q10.allocation, { trioCount: 3, duoCount: 0, soloCount: 1 });

  // 3. Verify formatting & zero floating-point drift
  assert.equal(formatCentsUSD(3999), '$39.99');
  assert.equal(formatCentsUSD(5499), '$54.99');
  assert.equal(formatCentsUSD(9498), '$94.98');
  assert.equal(formatCentsUSD(-425), '-$4.25');

  // 4. Verify tampering / double-discount prevention in checkout validator
  const validCheck = validateCheckoutBundleRequest({
    quantity: 3,
    clientTotalCents: 5499,
    authoritativeConfig: DEFAULT_BUNDLE_CENTS,
  });
  assert.equal(validCheck.valid, true);

  const tamperedCheck = validateCheckoutBundleRequest({
    quantity: 3,
    clientTotalCents: 4548, // attempted double discount
    authoritativeConfig: DEFAULT_BUNDLE_CENTS,
  });
  assert.equal(tamperedCheck.valid, false);
  assert.equal(tamperedCheck.authoritativePricing.finalTotalCents, 5499);

  // 5. Verify custom admin bundle pricing never charges more than solo * qty
  const customCheck = calculateOptimalBundlePricing(2, {
    soloPriceCents: 2000,
    duoPriceCents: 4500, // misconfigured higher than 2x solo
    trioPriceCents: 5500,
  });
  assert.equal(customCheck.finalTotalCents, 4000);
  assert.equal(customCheck.savingsCents, 0);
}

function runCartStorageTests() {
  // Valid v1 payload + legacy float price migration + clamping + duplicate merging
  const parsed = parseStoredCart(
    JSON.stringify([
      {
        productId: 'galaxyglow',
        name: 'Bloomora GalaxyGlow',
        sku: '',
        price: 21.5,
        image: '/hero.webp',
        quantity: 2,
      },
      {
        productId: 'galaxyglow',
        name: 'Bloomora GalaxyGlow',
        sku: '',
        unitPriceCents: 2150,
        quantity: 1,
      },
      {
        productId: 'invalid-zero',
        name: 'Zero Qty',
        quantity: 0,
      },
    ])
  );
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].quantity, 3);
  assert.equal(parsed[0].unitPriceCents, 2150);

  // Clamp over max 20
  const clamped = parseStoredCart(
    JSON.stringify([{ productId: 'galaxyglow', name: 'GalaxyGlow', quantity: 99 }])
  );
  assert.equal(clamped[0].quantity, 20);

  // Corrupted / invalid storage recovery
  assert.deepEqual(parseStoredCart(null), []);
  assert.deepEqual(parseStoredCart('{bad json'), []);
  assert.deepEqual(parseStoredCart('{"not":"an-array"}'), []);
}

function runProfitCalculatorTests() {
  assert.equal(percentToBps(2.9), 290);
  assert.equal(percentToBps(3.0), 300);
  assert.equal(percentToBps(-1), 0);

  // Exact Duo Glow example: revenue 3999, unit cost 500 x 2 = 1000, shipping 450,
  // 2.9% of 3999 = 116 + 30 = 146 fee, 3% of 3999 = 120 reserve, packaging 50
  const duoProfit = calculateOrderContributionCents({
    quantity: 2,
    revenueCents: 3999,
    unitProductCostCents: 500,
    shippingCostCents: 450,
    paymentFeeBps: 290,
    paymentFixedFeeCents: 30,
    refundReserveBps: 300,
    packagingCostCents: 50,
  });

  assert.equal(duoProfit.productCostCents, 1000);
  assert.equal(duoProfit.paymentFeeCents, 146);
  assert.equal(duoProfit.refundReserveCents, 120);
  assert.equal(duoProfit.totalCostsAndReservesCents, 1766);
  assert.equal(duoProfit.netContributionCents, 2233);
  assert.equal(duoProfit.isProfitable, true);

  // Compare across all 3 tiers cleanly
  const rows = compareBundleEconomics({
    bundleConfig: DEFAULT_BUNDLE_CENTS,
    unitProductCostCents: 600,
    shippingCostPerOrderCents: 450,
    paymentFeeBps: 290,
    paymentFixedFeeCents: 30,
    refundReserveBps: 300,
    packagingCostCents: 0,
  });
  assert.equal(rows.length, 3);
  assert.equal(rows[0].result.revenueCents, 2150);
  assert.equal(rows[1].result.revenueCents, 3999);
  assert.equal(rows[2].result.revenueCents, 5499);
  assert.ok(rows[2].result.netContributionCents > rows[0].result.netContributionCents);
}

runPricingTests();
runCartStorageTests();
runProfitCalculatorTests();
console.log('All Bloomora bundle pricing, cart persistence, and profit calculator unit tests passed.');
