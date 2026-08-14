// lib/payments/verify-payment.js
// Server-side payment confirmation. Verifies the Razorpay signature FIRST
// (never trust the client), then marks the Order paid and decrements variant
// stock exactly once. Idempotent: an already-paid order is a no-op success, so
// a retried webhook or double-submit cannot double-decrement stock.
import { connectToDatabase } from "../db.js";
import Order from "../../models/Order.js";
import Product from "../../models/Product.js";
import { verifyPaymentSignature } from "./verify-signature.js";

export async function verifyPayment({ razorpayOrderId, razorpayPaymentId, razorpaySignature } = {}) {
  const valid = verifyPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    secret: process.env.RAZORPAY_KEY_SECRET,
  });
  if (!valid) return { ok: false, status: 400, error: "Invalid payment signature" };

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