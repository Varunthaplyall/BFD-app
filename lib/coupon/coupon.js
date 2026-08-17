// lib/coupon/coupon.js
// Pure coupon math. The server calls these when applying a coupon at checkout;
// the client only previews. All amounts in INR.

export function isCouponApplicable(coupon, subtotal) {
  if (!coupon || coupon.active === false) return false;
  if (coupon.minOrderValue && subtotal < coupon.minOrderValue) return false;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return false;
  return true;
}

export function computeCouponDiscount(coupon, subtotal) {
  if (!isCouponApplicable(coupon, subtotal)) return 0;
  let discount = 0;
  if (coupon.type === "percentage") {
    discount = (subtotal * coupon.value) / 100;
  } else if (coupon.type === "fixed") {
    discount = coupon.value;
  }
  if (coupon.maxDiscount != null) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  // Never discount more than the subtotal itself.
  return Math.max(0, Math.min(discount, subtotal));
}
