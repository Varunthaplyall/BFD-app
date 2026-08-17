// lib/rental/availability.js
// Pure, server-side availability math for costume rentals. The server is the
// single source of truth (spec §53/§62): client never dictates stock or totals.
//
// A reservation is an "active hold" on a variant's rental pool while its dates
// overlap the requested window AND its status is one of the in-flight states.
// Units are blocked across the whole overlapping span, not just the start date,
// because a costume out on day 1 of an overlap is still out on day 3.

// Reservation statuses that occupy inventory. Anything terminal (returned,
// cancelled, completed, failed) frees the units back to the pool.
const ACTIVE_STATUSES = new Set([
  "pending",
  "confirmed",
  "ready",
  "out",
]);

// Inclusive-overlap test. Returns true when the two [start, return] ranges
// share at least one day. The return day is still occupied (the costume must be
// back by then), so touching boundaries overlap: [1,5] vs [5,9] => overlap.
export function datesOverlap(aStart, aReturn, bStart, bReturn) {
  const aS = new Date(aStart).getTime();
  const aR = new Date(aReturn).getTime();
  const bS = new Date(bStart).getTime();
  const bR = new Date(bReturn).getTime();
  return aS <= bR && bS <= aR;
}

// Sum the qty of reservations that overlap [requestedStart, requestedReturn]
// and are still in an active (inventory-occupying) state.
export function reservedQtyOverlapping(reservations, requestedStart, requestedReturn) {
  let total = 0;
  for (const r of reservations || []) {
    if (!ACTIVE_STATUSES.has(r.reservationStatus)) continue;
    if (datesOverlap(r.startDate, r.returnDate, requestedStart, requestedReturn)) {
      total += Number(r.qty) || 0;
    }
  }
  return total;
}

// Available units of a variant over a window = rentalStock minus the qty
// reserved by overlapping active reservations. Never negative.
export function computeAvailableUnits({
  rentalStock,
  reservations,
  requestedStart,
  requestedReturn,
}) {
  const reserved = reservedQtyOverlapping(reservations, requestedStart, requestedReturn);
  const available = Number(rentalStock) - reserved;
  return available < 0 ? 0 : available;
}
