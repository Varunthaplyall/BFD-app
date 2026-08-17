import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Order.js", () => ({ default: {} }));

import * as ord from "./orders.js";

describe("isValidOrderStatus", () => {
  it("accepts valid statuses", () => {
    expect(ord.isValidOrderStatus("shipped")).toBe(true);
  });
  it("rejects invalid statuses", () => {
    expect(ord.isValidOrderStatus("bogus")).toBe(false);
  });
});

describe("updateOrderStatus", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects invalid status with 400", async () => {
    const res = await ord.updateOrderStatus("o1", "nonsense");
    expect(res.ok).toBe(false);
    expect(res.status).toBe(400);
  });

  it("returns 404 when order missing", async () => {
    const Order = (await import("../../models/Order.js")).default;
    Order.findByIdAndUpdate = vi.fn(async () => null);
    const res = await ord.updateOrderStatus("o1", "shipped");
    expect(res.ok).toBe(false);
    expect(res.status).toBe(404);
  });

  it("updates and returns 200", async () => {
    const Order = (await import("../../models/Order.js")).default;
    Order.findByIdAndUpdate = vi.fn(async (id, data) => ({ _id: id, ...data, toObject: () => ({ _id: id, ...data }) }));
    const res = await ord.updateOrderStatus("o1", "shipped");
    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);
    expect(res.order.orderStatus).toBe("shipped");
  });
});

describe("listOrders", () => {
  beforeEach(() => vi.clearAllMocks());

  it("applies status filter and pagination", async () => {
    const Order = (await import("../../models/Order.js")).default;
    Order.find = vi.fn(() => ({
      sort: () => ({ skip: () => ({ limit: () => ({ populate: () => ({ populate: () => ({ lean: () => Promise.resolve([]) }) }) }) }) }),
      populate: () => ({
        sort: () => ({ skip: () => ({ limit: () => ({ populate: () => ({ populate: () => ({ lean: () => Promise.resolve([]) }) }) }) }) }),
        lean: () => Promise.resolve([]),
      }),
      lean: () => Promise.resolve([]),
    }));
    Order.countDocuments = vi.fn(async () => 10);
    const res = await ord.listOrders({ status: "paid", page: 1, pageSize: 5 });
    expect(res.totalPages).toBe(2);
  });
});

describe("serializeOrder", () => {
  it("serializes nested refs safely", () => {
    const out = ord.serializeOrder({
      _id: "64f000000000000000000050",
      user: { _id: "64f000000000000000000001", name: "A", email: "a@x.com" },
      items: [{ product: { _id: "64f000000000000000000099", name: "P", slug: "p" }, qty: 2, size: "M", color: "red", price: 10 }],
      shippingAddress: { name: "A", line1: "x", city: "y", state: "z", pincode: "560001", phone: "9876543210" },
      subtotal: 20, shippingFee: 0, total: 20,
      paymentStatus: "paid", orderStatus: "placed",
      createdAt: new Date("2026-01-01T00:00:00Z"),
    });
    expect(out.id).toBe("64f000000000000000000050");
    expect(out.user.id).toBe("64f000000000000000000001");
    expect(out.items[0].product.name).toBe("P");
  });
});
