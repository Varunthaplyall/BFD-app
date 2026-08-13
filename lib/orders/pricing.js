// lib/orders/pricing.js
// Pure pricing helpers used by both the checkout page and the server-side
// order creation. Amounts are INR rupees.

import { SHIPPING_FEE, SHIPPING_FREE_THRESHOLD } from "./constants.js";

export function calculateSubtotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0);
}

export function calculateShipping(subtotal) {
  return subtotal >= SHIPPING_FREE_THRESHOLD ? 0 : SHIPPING_FEE;
}

export function calculateTotal(subtotal, shippingFee) {
  return subtotal + shippingFee;
}