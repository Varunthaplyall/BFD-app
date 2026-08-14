// lib/payments/verify-signature.js
// Razorpay signature verification: HMAC-SHA256 of `${orderId}|${paymentId}`
// keyed by the secret, compared against the `razorpay_signature` the client
// returns. Constant-time compare (timingSafeEqual) so signature verification
// cannot be timing-attacked.
import crypto from "crypto";

export function verifyPaymentSignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  secret,
} = {}) {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !secret) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(razorpaySignature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}