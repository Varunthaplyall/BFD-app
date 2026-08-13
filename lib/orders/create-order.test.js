import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Product.js", () => ({ default: { find: vi.fn() } }));
vi.mock("../../models/Order.js", () => ({ default: { create: vi.fn() } }));

import { createOrder } from "./create-order.js";
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";

const id = (n) => `64f${String(n).padStart(21, "0")}`;
const productDoc = (n, overrides = {}) => ({
  _id: id(n),
  name: `Product ${n}`,
  slug: `product-${n}`,
  price: 100 * n,
  variants: [
    { size: "M", color: "black", stock: 5 },
    { size: "L", color: "blue", stock: 10 },
  ],
});

describe("createOrder", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates an order with server-priced items and pending payment", async () => {
    const userId = id(100);
    const cartItems = [
      { productId: id(1), qty: 2, size: "M", color: "black" },
      { productId: id(2), qty: 1, size: "L", color: "blue" },
    ];
    const address = {
      name: "Asha Sharma",
      line1: "12 MG Road",
      line2: "Near Metro",
      city: "Bangalore",
      state: "Karnataka",
      pincode: "560001",
      phone: "9876543210",
    };

    Product.find.mockReturnValue({ lean: async () => [productDoc(1), productDoc(2)] });

    const createdOrder = {
      _id: id(200),
      user: userId,
      items: [
        { product: id(1), qty: 2, size: "M", color: "black", price: 100 },
        { product: id(2), qty: 1, size: "L", color: "blue", price: 200 },
      ],
      shippingAddress: address,
      subtotal: 400,
      shippingFee: 50,
      total: 450,
      paymentStatus: "pending",
      orderStatus: "created",
      createdAt: new Date(),
    };
    Order.create.mockResolvedValue(createdOrder);

    const order = await createOrder(userId, cartItems, address);

    expect(Product.find).toHaveBeenCalledWith({ _id: { $in: [id(1), id(2)] } });
    expect(Order.create).toHaveBeenCalledWith(expect.objectContaining({
      user: userId,
      items: expect.arrayContaining([
        expect.objectContaining({ product: id(1), qty: 2, price: 100 }),
        expect.objectContaining({ product: id(2), qty: 1, price: 200 }),
      ]),
      shippingAddress: address,
      subtotal: 400,
      total: 450,
      paymentStatus: "pending",
      orderStatus: "created",
    }));
    expect(order._id).toBe(id(200));
  });

  it("throws when a cart product is not found in DB", async () => {
    Product.find.mockReturnValue({ lean: async () => [productDoc(1)] });
    await expect(createOrder(id(100), [{ productId: id(999), qty: 1, size: "M", color: "black" }], {
      name: "A",
      line1: "x",
      city: "y",
      state: "z",
      pincode: "560001",
      phone: "9876543210",
    })).rejects.toThrow("Product not found");
  });

  it("throws when variant stock is insufficient", async () => {
    Product.find.mockReturnValue({ lean: async () => [{ ...productDoc(1), variants: [{ size: "M", color: "black", stock: 1 }] }] });
    await expect(createOrder(id(100), [{ productId: id(1), qty: 2, size: "M", color: "black" }], {
      name: "A",
      line1: "x",
      city: "y",
      state: "z",
      pincode: "560001",
      phone: "9876543210",
    })).rejects.toThrow("Insufficient stock");
  });
});