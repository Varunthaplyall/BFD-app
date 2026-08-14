// lib/payments/create-razorpay-order.js
// Creates a Razorpay order for an existing pending Order. Amount is sent in
// paise (INR * 100) per Razorpay's API contract. Auth uses HTTP Basic with the
// key id:secret — no SDK dependency.
import { connectToDatabase } from "../db.js";
import Order from "../../models/Order.js";

const RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/checkout/orders";

export async function createRazorpayOrder({ orderId } = {}) {
  await connectToDatabase();
  const order = await Order.findById(orderId);
  if (!order) return { ok: false, status: 404, error: "Order not found" };
  if (order.paymentStatus === "paid") return { ok: false, status: 409, error: "Order already paid" };

  const amountPaise = Math.round(order.total * 100);
  const auth = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
  ).toString("base64");

  const response = await fetch(RAZORPAY_ORDERS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: String(order._id) }),
  });

  if (!response.ok) {
    return { ok: false, status: response.status, error: "Razorpay order creation failed" };
  }

  const data = await response.json();
  return { ok: true, status: 200, razorpayOrderId: data.id };
}