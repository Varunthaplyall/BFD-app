// lib/admin/stats.js
// Dashboard rollup. All counts come from the existing collections; no new
// schema. Revenue sums only paid orders (matches the payment-lifecycle
// ownership in Phase 5). Low-stock is derived from the same threshold the
// storefront uses for "only N left" labels.

import { connectToDatabase } from "../db.js";
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";

export async function getDashboardStats() {
  await connectToDatabase();

  const [products, orders, paidOrders] = await Promise.all([
    Product.find({}).lean(),
    Order.find({}).lean(),
    Order.find({ paymentStatus: "paid" }).lean(),
  ]);

  const activeProducts = products.filter((p) => p.isActive !== false);
  let outOfStock = 0;
  let lowStock = 0;
  for (const p of products) {
    const hasStock = (p.variants || []).some((v) => v.stock > 0);
    if (!hasStock) outOfStock += 1;
    const minStock = Math.min(...(p.variants || []).map((v) => v.stock));
    if (hasStock && minStock > 0 && minStock <= 5) lowStock += 1;
  }

  const totalRevenue = paidOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const paidCount = paidOrders.length;
  const pendingPayment = orders.filter((o) => o.paymentStatus === "pending").length;

  return {
    totalProducts: products.length,
    activeProducts: activeProducts.length,
    inactiveProducts: products.length - activeProducts.length,
    outOfStockProducts: outOfStock,
    lowStockProducts: lowStock,
    totalOrders: orders.length,
    paidOrders: paidCount,
    pendingPaymentOrders: pendingPayment,
    totalRevenue,
  };
}
