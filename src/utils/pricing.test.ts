import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDiscountAmount, calculateMarketplaceSettlement } from './pricing.ts';

test('loyalty discount is 3% with a maximum of Rp25,000', () => {
  assert.equal(calculateDiscountAmount(550000, 3), 16500);
  assert.equal(calculateDiscountAmount(1000000, 3), 25000);
});

test('discount is not available below the Rp350,000 minimum order', () => {
  assert.equal(calculateDiscountAmount(329000, 3), 0);
});

test('platform funds the discount while guide payout stays at 88% of package price', () => {
  const result = calculateMarketplaceSettlement(649000, 19470);
  assert.equal(result.platformCommissionAmount, 77880);
  assert.equal(result.guidePayoutAmount, 571120);
  assert.equal(result.totalAmount, 634530);
  assert.equal(result.platformNetAmount, 63410);
});
