// lib/orders/create-order.js
// Server-side order creation. Validates cart against the live DB (prices,
// stock, product existence), computes totals, and writes an Order with
// paymentStatus: "pending". Never trusts client-reported prices or stock.

import { connectToDatabase } from "../db.js";
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";
import { calculateSubtotal, calculateShipping, calculateTotal } from "./pricing.js";
import { SHIPPING_FEE, SHIPPING_FREE_THRESHOLD } from "./constants.js";

function findVariant(product, size, color) {
  return product.variants?.find((v) => v.size === size && v.color === color);
}

export async function createOrder(userId, cartItems, shippingAddress) {
  await connectToDatabase();

  if (!cartItems || cartItems.length === 0) throw new Error("Cart is empty");

  const productIds = cartItems.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const productById = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = [];
  for (const item of cartItems) {
    const product = productById.get(item.productId);
    if (!product) throw new Error(`Product not found: ${item.productId}`);

    const variant = findVariant(product, item.size, item.color);
    if (!variant) throw new Error(`Variant not found for ${item.productId}: ${item.size}/${item.color}`);
    if (variant.stock < item.qty) throw new Error(`Insufficient stock for ${product.name} (${item.size}/${item.color})`);

    orderItems.push({
      product: product._id,
      qty: item.qty,
      size: item.size,
      color: item.color,
      price: product.price,
    });
  }

  const subtotal = calculateSubtotal(orderItems);
  const shippingFee = calculateShipping(subtotal);
  const total = calculateTotal(subtotal, shippingFee);

  const order = await Order.create({
    user: userId,
    items: orderItems,
    shippingAddress,
    subtotal,
    shippingFee,
    total,
    paymentStatus: "pending",
    orderStatus: "created",
  });

  return order;
}