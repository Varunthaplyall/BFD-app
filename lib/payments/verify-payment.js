// lib/payments/verify-payment.js
// Server-side payment confirmation. Verifies the Razorpay signature FIRST
// (never trust the client), then marks the Order paid and decrements variant
// stock exactly once. Idempotent: an already-paid order is a no-op success, so
// a retried webhook or double-submit cannot double-decrement stock.
//
// Two callers:
//  - The client verify route passes the `razorpay_signature` from the checkout
//    modal, which is the HMAC of `orderId|paymentId`. We re-verify it here.
//  - The webhook has already verified the `x-razorpay-signature` (HMAC over the
//    raw body) before calling us, so it passes `alreadyVerified: true` to skip
//    the `orderId|paymentId` re-check (that HMAC would not match the raw-body
//    signature). Do not flip this flag for any unverified caller.
import { connectToDatabase } from "../db.js";
import Order from "../../models/Order.js";
import Product from "../../models/Product.js";
import { verifyPaymentSignature } from "./verify-signature.js";

export async function verifyPayment({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  alreadyVerified = false,
} = {}) {
  if (!alreadyVerified) {
    const valid = verifyPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      secret: process.env.RAZORPAY_KEY_SECRET,
    });
    if (!valid) return { ok: false, status: 400, error: "Invalid payment signature" };
  }

  await connectToDatabase();
  const order = await Order.findOne({ razorpayOrderId });
  if (!order) return { ok: false, status: 404, error: "Order not found" };
  if (order.paymentStatus === "paid") return { ok: true, status: 200 };

  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    const variant = product.variants.find((v) => v.size === item.size && v.color === item.color);
    if (variant) {
      variant.stock = Math.max(0, variant.stock - item.qty);
      await product.save();
    }
  }

  order.paymentStatus = "paid";
  order.razorpayPaymentId = razorpayPaymentId;
  await order.save();
  return { ok: true, status: 200 };
}