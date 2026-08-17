// lib/cart/cart.js
// Pure, immutable cart operations. The reducer in components/CartProvider.js
// dispatches into these; the order/reservation APIs re-validate prices, stock and
// availability server-side, so this is display/session state only.
//
// Phase 10 (rental UX): a cart line gains a `mode` ("buy" | "rent"). A rent line
// also carries `startDate`/`returnDate` and a `deposit`. Two rent lines for the
// same product+variant are the SAME line only when their date windows match
// (you can't merge two different bookings). `cartKey` encodes all of that.

export function cartKey(item) {
  const base = `${item.productId}:${item.size}:${item.color}`;
  if (item.mode === "rent") {
    return `${base}:rent:${item.startDate}:${item.returnDate}`;
  }
  return `${base}:buy`;
}

// A positive integer ceiling for a line quantity: the variant's stock/deposit
// snapshot taken at add time. Falls back to `qty` when stock is unknown.
function capQty(qty, stock) {
  return typeof stock === "number" && Number.isFinite(stock) ? Math.min(qty, stock) : qty;
}

export function isRentalLine(item) {
  return item?.mode === "rent";
}

export function addItem(cart, item) {
  const key = cartKey(item);
  const existing = cart.find((entry) => cartKey(entry) === key);
  if (!existing) {
    return [...cart, { ...item, mode: item.mode || "buy", qty: capQty(item.qty, item.stock) }];
  }
  return cart.map((entry) =>
    cartKey(entry) === key ? { ...entry, qty: capQty(entry.qty + item.qty, entry.stock) } : entry
  );
}

export function updateQty(cart, key, qty) {
  if (!Number.isInteger(qty) || qty < 1) return cart;
  return cart.map((entry) =>
    cartKey(entry) === key ? { ...entry, qty: capQty(qty, entry.stock) } : entry
  );
}

export function removeItem(cart, key) {
  return cart.filter((entry) => cartKey(entry) !== key);
}

// Subtotal of buy lines only (price * qty). Kept for backward-compatible callers.
export function cartSubtotal(cart) {
  return cart.reduce((sum, entry) => (isRentalLine(entry) ? sum : sum + entry.price * entry.qty), 0);
}

export function cartCount(cart) {
  return cart.reduce((sum, entry) => sum + entry.qty, 0);
}

// Subtotal of a single rental line: pricePerDay * days * qty. `price` on a rent
// line is the per-day rate (mirrors RentalReservation.pricePerDay).
export function rentalSubtotalFor(line) {
  if (!isRentalLine(line)) return 0;
  const start = new Date(line.startDate);
  const ret = new Date(line.returnDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const retDay = Date.UTC(ret.getUTCFullYear(), ret.getUTCMonth(), ret.getUTCDate());
  const days = Math.max(1, Math.round((retDay - startDay) / msPerDay) + 1);
  return line.price * days * line.qty;
}

// Split totals across buy and rent lines, plus the refundable deposit total
// captured for rentals. grandTotal = buySubtotal + rentSubtotal + depositTotal.
export function cartTotals(cart) {
  let buySubtotal = 0;
  let rentSubtotal = 0;
  let depositTotal = 0;
  for (const line of cart) {
    if (isRentalLine(line)) {
      rentSubtotal += rentalSubtotalFor(line);
      depositTotal += Number(line.deposit) || 0;
    } else {
      buySubtotal += line.price * line.qty;
    }
  }
  return {
    buySubtotal,
    rentSubtotal,
    depositTotal,
    grandTotal: buySubtotal + rentSubtotal + depositTotal,
  };
}
