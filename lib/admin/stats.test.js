import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Product.js", () => ({ default: {} }));
vi.mock("../../models/Order.js", () => ({ default: {} }));

import { getDashboardStats } from "./stats.js";

const productDoc = (variants, isActive = true) => ({ isActive, variants });

describe("getDashboardStats", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rolls up counts and revenue from paid orders only", async () => {
    const Product = (await import("../../models/Product.js")).default;
    const Order = (await import("../../models/Order.js")).default;

    Product.find = vi.fn(() => ({
      lean: () => Promise.resolve([
        productDoc([{ size: "M", color: "red", stock: 0 }]), // out of stock
        productDoc([{ size: "M", color: "red", stock: 3 }]), // low stock (<=5)
        productDoc([{ size: "M", color: "red", stock: 50 }], false), // inactive, in stock
      ]),
    }));
    Order.find = vi.fn((query) => ({
      lean: () => Promise.resolve((() => {
        if (query && query.paymentStatus === "paid") {
          return [{ total: 100 }, { total: 50 }];
        }
        return [{ paymentStatus: "paid", total: 100 }, { paymentStatus: "paid", total: 50 }, { paymentStatus: "pending", total: 999 }];
      })()),
    }));

    const stats = await getDashboardStats();
    expect(stats.totalProducts).toBe(3);
    expect(stats.activeProducts).toBe(2);
    expect(stats.inactiveProducts).toBe(1);
    expect(stats.outOfStockProducts).toBe(1);
    expect(stats.lowStockProducts).toBe(1);
    expect(stats.totalOrders).toBe(3);
    expect(stats.paidOrders).toBe(2);
    expect(stats.pendingPaymentOrders).toBe(1);
    expect(stats.totalRevenue).toBe(150);
  });
});
