// lib/orders/validation.js
// Client-safe validation for the checkout form and the server-side order
// creation endpoint. Pure functions, no side effects.

const REQUIRED_FIELDS = ["name", "line1", "city", "state", "pincode", "phone"];
const PINCODE_RE = /^\d{6}$/;
const PHONE_RE = /^\d{10}$/;

export function validateAddress(address) {
  const errors = [];
  for (const field of REQUIRED_FIELDS) {
    const val = address?.[field];
    if (!val || !String(val).trim()) errors.push(`${field} is required`);
  }
  if (address?.pincode && !PINCODE_RE.test(String(address.pincode).trim())) {
    errors.push("pincode must be 6 digits");
  }
  if (address?.phone && !PHONE_RE.test(String(address.phone).trim())) {
    errors.push("phone must be 10 digits");
  }
  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

export function validateCartItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, errors: ["Cart is empty"] };
  }
  return { ok: true };
}