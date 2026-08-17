// lib/rental/dates.js
// Client-side calendar-day helper mirroring lib/rental/pricing.js:rentalDays so
// the PDP/checkout can preview the day count without a server round-trip. The
// server remains the source of truth for pricing at reservation time.

export function rentalDays(startDate, returnDate) {
  const start = new Date(startDate);
  const ret = new Date(returnDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const retDay = Date.UTC(ret.getUTCFullYear(), ret.getUTCMonth(), ret.getUTCDate());
  const diffDays = Math.round((retDay - startDay) / msPerDay);
  return Math.max(1, diffDays + 1);
}
