import { describe, it, expect } from "vitest";
import mongoose from "mongoose";
import Order from "./Order.js";

const anId = () => new mongoose.Types.ObjectId();

const validItem = () => ({
  product: anId(),
  qty: 1,
  size: "M",
  color: "black",
  price: 499,
});

const validAddress = () => ({
  name: "Asha",
  line1: "1 MG Road",
  city: "Pune",
  state: "MH",
  pincode: "411001",
  phone: "9990001111",
});

describe("Order model", () => {
  it("requires user, items, and shippingAddress", () => {
    const err = new Order({}).validateSync();
    expect(err.errors.user).toBeDefined();
    expect(err.errors.items).toBeDefined();
    expect(err.errors.shippingAddress).toBeDefined();
  });

  it("rejects an order with no items", () => {
    const err = new Order({
      user: anId(),
      items: [],
      shippingAddress: validAddress(),
      subtotal: 0,
      total: 0,
    }).validateSync();
    expect(err.errors.items).toBeDefined();
  });

  it("defaults paymentStatus, orderStatus, and shippingFee", () => {
    const order = new Order({
      user: anId(),
      items: [validItem()],
      shippingAddress: validAddress(),
      subtotal: 499,
      total: 499,
    });
    expect(order.paymentStatus).toBe("pending");
    expect(order.orderStatus).toBe("placed");
    expect(order.shippingFee).toBe(0);
  });

  it("accepts a fully-formed order", () => {
    const err = new Order({
      user: anId(),
      items: [validItem()],
      shippingAddress: validAddress(),
      subtotal: 499,
      total: 499,
    }).validateSync();
    expect(err).toBeUndefined();
  });

  it("rejects statuses outside their enums", () => {
    const err = new Order({
      user: anId(),
      items: [validItem()],
      shippingAddress: validAddress(),
      subtotal: 499,
      total: 499,
      paymentStatus: "refunded",
      orderStatus: "returned",
    }).validateSync();
    expect(err.errors.paymentStatus).toBeDefined();
    expect(err.errors.orderStatus).toBeDefined();
  });

  it("requires an item qty of at least 1", () => {
    const err = new Order({
      user: anId(),
      items: [{ ...validItem(), qty: 0 }],
      shippingAddress: validAddress(),
      subtotal: 0,
      total: 0,
    }).validateSync();
    expect(err.errors["items.0.qty"]).toBeDefined();
  });
});

describe("Order payment fields", () => {
  it("accepts razorpayOrderId and razorpayPaymentId as nullable strings", () => {
    const order = new Order({
      user: anId(),
      items: [validItem()],
      shippingAddress: validAddress(),
      subtotal: 100,
      shippingFee: 0,
      total: 100,
      razorpayOrderId: "order_123",
      razorpayPaymentId: "pay_456",
    });
    expect(order.razorpayOrderId).toBe("order_123");
    expect(order.razorpayPaymentId).toBe("pay_456");
  });

  it("allows a pending order without razorpay ids", () => {
    const order = new Order({
      user: anId(),
      items: [validItem()],
      shippingAddress: validAddress(),
      subtotal: 100,
      shippingFee: 0,
      total: 100,
    });
    expect(order.razorpayOrderId).toBeUndefined();
    expect(order.razorpayPaymentId).toBeUndefined();
  });
});
