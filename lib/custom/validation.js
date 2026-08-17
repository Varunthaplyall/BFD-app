// lib/custom/validation.js
// Pure client-safe validation for custom costume requests. Mirrors the form and
// the server-side creation endpoint. No side effects.

const REQUIRED = ["characterName", "eventType", "qty"];

export function validateCustomRequest(input = {}) {
  const errors = [];
  for (const field of REQUIRED) {
    const val = input[field];
    if (val === undefined || val === null || (typeof val === "string" && !val.trim())) {
      errors.push(`${field} is required`);
    }
  }
  const qty = Number(input.qty);
  if (input.qty !== undefined && (!Number.isInteger(qty) || qty < 1)) {
    errors.push("qty must be a positive integer");
  }
  if (input.budget !== undefined && input.budget !== null && input.budget !== "" && Number(input.budget) < 0) {
    errors.push("budget cannot be negative");
  }
  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}
