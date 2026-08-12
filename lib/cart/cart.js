// lib/cart/cart.js
// Pure, immutable cart operations. The reducer in components/CartProvider.js
// dispatches into these; the order API (lib/orders/) re-validates prices and
// stock server-side, so this is display/session state only.

export function cartKey(productId, size, color) {
  return `${productId}:${size}:${color}`;
}

// A positive integer ceiling for a line quantity: the variant's stock snapshot
// taken at add time. Falls back to `qty` when stock is unknown.
function capQty(qty, stock) {
  return typeof stock === "number" && Number.isFinite(stock) ? Math.min(qty, stock) : qty;
}

export function addItem(cart, item) {
  const key = cartKey(item.productId, item.size, item.color);
  const existing = cart.find((entry) => cartKey(entry.productId, entry.size, entry.color) === key);
  if (!existing) {
    return [...cart, { ...item, qty: capQty(item.qty, item.stock) }];
  }
  return cart.map((entry) =>
    cartKey(entry.productId, entry.size, entry.color) === key
      ? { ...entry, qty: capQty(entry.qty + item.qty, entry.stock) }
      : entry
  );
}

export function updateQty(cart, key, qty) {
  if (!Number.isInteger(qty) || qty < 1) return cart;
  return cart.map((entry) =>
    cartKey(entry.productId, entry.size, entry.color) === key
      ? { ...entry, qty: capQty(qty, entry.stock) }
      : entry
  );
}

export function removeItem(cart, key) {
  return cart.filter((entry) => cartKey(entry.productId, entry.size, entry.color) !== key);
}

export function cartSubtotal(cart) {
  return cart.reduce((sum, entry) => sum + entry.price * entry.qty, 0);
}

export function cartCount(cart) {
  return cart.reduce((sum, entry) => sum + entry.qty, 0);
}