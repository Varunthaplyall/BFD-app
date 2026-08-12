import { describe, it, expect } from "vitest";
import { cartKey, addItem, updateQty, removeItem, cartSubtotal, cartCount } from "./cart.js";

const item = (overrides = {}) => ({
  productId: "64f000000000000000000001",
  slug: "classic-cotton-tee",
  name: "Classic Cotton Tee",
  price: 799,
  image: "/placeholders/p1.svg",
  size: "M",
  color: "black",
  qty: 1,
  stock: 5,
  ...overrides,
});

describe("cartKey", () => {
  it("combines productId, size, and color", () => {
    expect(cartKey("p1", "M", "black")).toBe("p1:M:black");
  });
});

describe("addItem", () => {
  it("appends a new line", () => {
    const cart = addItem([], item());
    expect(cart).toHaveLength(1);
    expect(cart[0].qty).toBe(1);
  });

  it("merges an existing line by key and increments qty", () => {
    const cart = addItem(addItem([], item()), item());
    expect(cart).toHaveLength(1);
    expect(cart[0].qty).toBe(2);
  });

  it("keeps different size/color as separate lines", () => {
    const cart = addItem(addItem([], item()), item({ size: "L", color: "white" }));
    expect(cart).toHaveLength(2);
  });

  it("caps qty at the stock snapshot", () => {
    const cart = addItem(addItem([], item()), item({ qty: 9 }));
    expect(cart[0].qty).toBe(5);
  });

  it("does not cap when stock is unknown", () => {
    const cart = addItem([], item({ stock: undefined, qty: 3 }));
    expect(cart[0].qty).toBe(3);
  });

  it("does not mutate the input cart", () => {
    const original = [item()];
    const next = addItem(original, item({ size: "L" }));
    expect(original).toHaveLength(1);
    expect(original[0].qty).toBe(1);
    expect(next).toHaveLength(2);
  });
});

describe("updateQty", () => {
  it("updates qty for the matching key", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 3);
    expect(cart[0].qty).toBe(3);
  });

  it("clamps qty to the stock snapshot", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 99);
    expect(cart[0].qty).toBe(5);
  });

  it("ignores qty below 1", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 0);
    expect(cart[0].qty).toBe(1);
  });

  it("ignores non-integer qty", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 2.5);
    expect(cart[0].qty).toBe(1);
  });

  it("leaves other lines untouched", () => {
    const cart = updateQty(
      [item(), item({ size: "L", color: "white" })],
      "64f000000000000000000001:M:black",
      4
    );
    expect(cart[0].qty).toBe(4);
    expect(cart[1].qty).toBe(1);
  });
});

describe("removeItem", () => {
  it("removes the matching line", () => {
    const cart = removeItem([item(), item({ size: "L" })], "64f000000000000000000001:M:black");
    expect(cart).toHaveLength(1);
    expect(cart[0].size).toBe("L");
  });
});

describe("cartSubtotal", () => {
  it("sums price * qty across lines", () => {
    expect(cartSubtotal([item(), item({ price: 999, qty: 2 })])).toBe(799 + 1998);
  });
});

describe("cartCount", () => {
  it("sums qty across lines", () => {
    expect(cartCount([item(), item({ qty: 3 })])).toBe(4);
  });
});