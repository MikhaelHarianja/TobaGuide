/**
 * TobaGuide pricing policy. The database RPC is the source of truth;
 * these constants are used for UI explanations and local previews only.
 */
export const TOBAGUIDE_PRICING = {
  commissionRate: 12,
  serviceFee: 5000,
  minimumPromoOrder: 350000,
  maximumDiscount: 25000,
  loyaltyDiscountRate: 3,
  campaignMinRate: 2,
  campaignMaxRate: 3,
  loyaltyValidityDays: 30,
} as const;

export function calculateDiscountAmount(
  subtotal: number,
  percentage: number,
  maximum = TOBAGUIDE_PRICING.maximumDiscount
): number {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  const safePercentage = Math.max(0, Math.min(100, percentage));
  const safeMaximum = Math.max(0, Math.round(maximum));
  if (safeSubtotal < TOBAGUIDE_PRICING.minimumPromoOrder) return 0;
  return Math.min(Math.round((safeSubtotal * safePercentage) / 100), safeMaximum, safeSubtotal);
}

export function calculateMarketplaceSettlement(subtotal: number, discountAmount = 0) {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  const safeDiscount = Math.min(Math.max(0, Math.round(discountAmount)), safeSubtotal);
  const commission = Math.round((safeSubtotal * TOBAGUIDE_PRICING.commissionRate) / 100);
  const guidePayout = safeSubtotal - commission;
  const platformNet = commission + TOBAGUIDE_PRICING.serviceFee - safeDiscount;

  return {
    packagePrice: safeSubtotal,
    serviceFee: TOBAGUIDE_PRICING.serviceFee,
    discountAmount: safeDiscount,
    commissionRate: TOBAGUIDE_PRICING.commissionRate,
    platformCommissionAmount: commission,
    guidePayoutAmount: guidePayout,
    platformNetAmount: platformNet,
    totalAmount: safeSubtotal - safeDiscount + TOBAGUIDE_PRICING.serviceFee,
  };
}
