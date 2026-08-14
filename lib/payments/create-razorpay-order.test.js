import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Order.js", () => ({ default: { findById: vi.fn() } }));

import { createRazorpayOrder } from "./create-razorpay-order.js";
import Order from "../../models/Order.js";

describe("createRazorpayOrder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RAZORPAY_KEY_ID = "key_test";
    process.env.RAZORPAY_KEY_SECRET = "secret_test";
    vi.stubGlobal("fetch", vi.fn());
  });

  it("creates a Razorpay order with amount in paise and returns the id", async () => {
    Order.findById.mockResolvedValue({ _id: "order_1", total: 1697, paymentStatus: "pending" });
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "rzp_order_1", amount: 169700, currency: "INR" }),
    });

    const result = await createRazorpayOrder({ orderId: "order_1" });
    expect(result.ok).toBe(true);
    expect(result.razorpayOrderId).toBe("rzp_order_1");
    const [, init] = global.fetch.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toMatchObject({ amount: 169700, currency: "INR" });
    // Basic auth header present
    expect(init.headers.Authorization).toMatch(/^Basic /);
  });

  it("rejects when the order is not found", async () => {
    Order.findById.mockResolvedValue(null);
    const result = await createRazorpayOrder({ orderId: "missing" });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(404);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rejects when the order is already paid", async () => {
    Order.findById.mockResolvedValue({ _id: "order_1", total: 100, paymentStatus: "paid" });
    const result = await createRazorpayOrder({ orderId: "order_1" });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(409);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("propagates a Razorpay API error as a 402", async () => {
    Order.findById.mockResolvedValue({ _id: "order_1", total: 100, paymentStatus: "pending" });
    global.fetch.mockResolvedValue({ ok: false, status: 402, json: async () => ({ error: { description: "bad request" } }) });
    const result = await createRazorpayOrder({ orderId: "order_1" });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(402);
  });
});