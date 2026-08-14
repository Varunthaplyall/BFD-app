import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Order.js", () => ({ default: { findOne: vi.fn() } }));
vi.mock("../../models/Product.js", () => ({ default: { findById: vi.fn() } }));
vi.mock("./verify-signature.js", () => ({ verifyPaymentSignature: vi.fn() }));

import { verifyPayment } from "./verify-payment.js";
import { verifyPaymentSignature } from "./verify-signature.js";
import Order from "../../models/Order.js";
import Product from "../../models/Product.js";

describe("verifyPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyPaymentSignature.mockReturnValue(true);
  });

  const valid = { razorpayOrderId: "rzp_o1", razorpayPaymentId: "pay_1", razorpaySignature: "sig" };

  it("rejects an invalid signature", async () => {
    verifyPaymentSignature.mockReturnValue(false);
    const result = await verifyPayment(valid);
    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(Order.findOne).not.toHaveBeenCalled();
  });

  it("marks the order paid and decrements stock", async () => {
    const save = vi.fn();
    const order = {
      _id: "order_1",
      paymentStatus: "pending",
      razorpayOrderId: "rzp_o1",
      items: [{ product: "p1", qty: 2, size: "M", color: "black" }],
      save,
    };
    Order.findOne.mockResolvedValue(order);
    const product = {
      variants: [{ size: "M", color: "black", stock: 5 }],
      save: vi.fn(),
    };
    Product.findById.mockResolvedValue(product);

    const result = await verifyPayment(valid);
    expect(result.ok).toBe(true);
    expect(order.paymentStatus).toBe("paid");
    expect(order.razorpayPaymentId).toBe("pay_1");
    expect(product.variants[0].stock).toBe(3);
    expect(product.save).toHaveBeenCalled();
    expect(save).toHaveBeenCalled();
  });

  it("is idempotent when the order is already paid", async () => {
    const save = vi.fn();
    Order.findOne.mockResolvedValue({ paymentStatus: "paid", save });
    const result = await verifyPayment(valid);
    expect(result.ok).toBe(true);
    expect(Product.findById).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("returns 404 when the order is not found", async () => {
    Order.findOne.mockResolvedValue(null);
    const result = await verifyPayment(valid);
    expect(result.ok).toBe(false);
    expect(result.status).toBe(404);
  });
});