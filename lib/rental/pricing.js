// lib/rental/pricing.js
// Pure pricing helpers for costume rentals (INR rupees). Mirrors lib/orders/
// pricing.js conventions: pure, no side effects, server is the source of truth
// (spec §53/§62) so checkout re-derives every amount from DB-snapshotted values.

// Round to the nearest whole rupee (half up). Rental prices are quoted in rupees
// and Razorpay billing happens in paise elsewhere, so we keep the integer rupee.
export function roundInr(amount) {
  return Math.round(Number(amount));
}

// Calendar days a costume is out, counting distinct dates touched (inclusive of
// both the pickup day and the return day). A 1→3 booking covers Oct 1, 2, 3 = 3
// days, regardless of the wall-clock times chosen; same-day is 1 day minimum.
// We measure by calendar date only (not 24h blocks) so a 20:00 pickup and 08:00
// return still spans the three dates 1/2/3.
export function rentalDays(startDate, returnDate) {
  const start = new Date(startDate);
  const ret = new Date(returnDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const retDay = Date.UTC(ret.getUTCFullYear(), ret.getUTCMonth(), ret.getUTCDate());
  const diffDays = Math.round((retDay - startDay) / msPerDay);
  return Math.max(1, diffDays + 1);
}

// pricePerDay * days * qty, rounded to a whole rupee.
export function calculateRentalSubtotal(pricePerDay, days, qty) {
  return roundInr(pricePerDay * days * qty);
}

// Total the customer pays up front: rental subtotal + the refundable deposit.
// The deposit is returned on undamaged return, but is captured at reservation.
export function calculateRentalTotal(rentalSubtotal, securityDeposit) {
  return roundInr(rentalSubtotal) + roundInr(securityDeposit);
}
