// lib/admin/orders.js
// Admin order management. Lists orders (with populated customer + product
// snapshots) and lets an admin advance orderStatus through its allowed
// lifecycle. Payment status is owned by the payment flow and is never mutated
// here.

import { connectToDatabase } from "../db.js";
import Order from "../../models/Order.js";

const VALID_STATUSES = ["placed", "processing", "shipped", "delivered", "cancelled"];

const DEFAULT_PAGE_SIZE = 20;

export function isValidOrderStatus(status) {
  return VALID_STATUSES.includes(status);
}

export async function listOrders({ status, page = 1, pageSize = DEFAULT_PAGE_SIZE, sort = "newest" } = {}) {
  await connectToDatabase();
  const query = {};
  if (status && status !== "all") query.orderStatus = status;

  const safePage = Math.max(1, Number(page) || 1);
  const safeSize = Math.max(1, Number(pageSize) || DEFAULT_PAGE_SIZE);
  const sortOption = sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };

  const [docs, total] = await Promise.all([
    Order.find(query)
      .sort(sortOption)
      .skip((safePage - 1) * safeSize)
      .limit(safeSize)
      .populate("user", "name email")
      .populate("items.product", "name slug")
      .lean(),
    Order.countDocuments(query),
  ]);

  const items = docs.map(serializeOrder);
  return { items, total, page: safePage, pageSize: safeSize, totalPages: Math.ceil(total / safeSize) };
}

export async function updateOrderStatus(id, status) {
  if (!isValidOrderStatus(status)) {
    return { ok: false, status: 400, errors: [`Invalid order status: ${status}`] };
  }
  await connectToDatabase();
  const updated = await Order.findByIdAndUpdate(id, { orderStatus: status }, { new: true, runValidators: true });
  if (!updated) return { ok: false, status: 404, errors: ["Order not found"] };
  return { ok: true, status: 200, order: serializeOrder(updated.toObject()) };
}

export function serializeOrder(doc) {
  return {
    id: String(doc._id),
    user: doc.user
      ? { id: String(doc.user._id), name: doc.user.name, email: doc.user.email }
      : null,
    items: (doc.items || []).map((it) => ({
      product: it.product
        ? { id: String(it.product._id), name: it.product.name, slug: it.product.slug }
        : null,
      qty: it.qty,
      size: it.size,
      color: it.color,
      price: it.price,
    })),
    shippingAddress: doc.shippingAddress,
    subtotal: doc.subtotal,
    shippingFee: doc.shippingFee,
    total: doc.total,
    paymentStatus: doc.paymentStatus,
    orderStatus: doc.orderStatus,
    razorpayOrderId: doc.razorpayOrderId ?? null,
    razorpayPaymentId: doc.razorpayPaymentId ?? null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}
