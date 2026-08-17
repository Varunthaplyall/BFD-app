import { describe, it, expect } from "vitest";
import {
  cartKey,
  addItem,
  updateQty,
  removeItem,
  cartSubtotal,
  cartCount,
  rentalSubtotalFor,
  cartTotals,
  isRentalLine,
} from "./cart.js";

describe("cart v2 (rental-aware)", () => {
  it("keys a buy line by product/size/color", () => {
    expect(cartKey({ productId: "p1", size: "M", color: "red", mode: "buy" })).toBe("p1:M:red:buy");
  });

  it("keys a rent line by product/size/color/mode and start/return dates", () => {
    const key = cartKey({
      productId: "p1",
      size: "M",
      color: "red",
      mode: "rent",
      startDate: "2026-10-01",
      returnDate: "2026-10-03",
    });
    expect(key).toContain("p1:M:red:rent:");
    expect(key).toContain("2026-10-01");
    expect(key).toContain("2026-10-03");
  });

  it("adds a buy line", () => {
    const cart = addItem([], { productId: "p1", size: "M", color: "red", mode: "buy", qty: 1, price: 100 });
    expect(cart).toHaveLength(1);
    expect(cart[0].mode).toBe("buy");
  });

  it("adds a rent line that carries dates and per-day price", () => {
    const cart = addItem([], {
      productId: "p1",
      size: "M",
      color: "red",
      mode: "rent",
      qty: 1,
      price: 100, // rentalPricePerDay
      startDate: "2026-10-01",
      returnDate: "2026-10-03",
      deposit: 500,
    });
    expect(cart[0].mode).toBe("rent");
    expect(cart[0].deposit).toBe(500);
  });

  it("merges when the same rent line (same dates) is added twice", () => {
    const first = addItem([], { productId: "p1", size: "M", color: "red", mode: "rent", qty: 1, price: 100, startDate: "2026-10-01", returnDate: "2026-10-03" });
    const second = addItem(first, { productId: "p1", size: "M", color: "red", mode: "rent", qty: 2, price: 100, startDate: "2026-10-01", returnDate: "2026-10-03" });
    expect(second).toHaveLength(1);
    expect(second[0].qty).toBe(3);
  });

  it("keeps two rent lines with different dates separate", () => {
    const a = addItem([], { productId: "p1", size: "M", color: "red", mode: "rent", qty: 1, price: 100, startDate: "2026-10-01", returnDate: "2026-10-03" });
    const b = addItem(a, { productId: "p1", size: "M", color: "red", mode: "rent", qty: 1, price: 100, startDate: "2026-10-10", returnDate: "2026-10-12" });
    expect(b).toHaveLength(2);
  });

  it("flags rental lines", () => {
    expect(isRentalLine({ mode: "rent" })).toBe(true);
    expect(isRentalLine({ mode: "buy" })).toBe(false);
  });

  it("computes rental subtotal using per-day price × days × qty", () => {
    const line = { mode: "rent", price: 100, qty: 2, startDate: "2026-10-01", returnDate: "2026-10-03" };
    // 3 days × 100 × 2 = 600
    expect(rentalSubtotalFor(line)).toBe(600);
  });

  it("cartTotals splits buy and rent and sums deposits", () => {
    const cart = [
      { mode: "buy", price: 200, qty: 1 },
      { mode: "rent", price: 100, qty: 1, startDate: "2026-10-01", returnDate: "2026-10-03", deposit: 500 },
      { mode: "rent", price: 100, qty: 1, startDate: "2026-10-01", returnDate: "2026-10-03", deposit: 500 },
    ];
    const totals = cartTotals(cart);
    expect(totals.buySubtotal).toBe(200);
    expect(totals.rentSubtotal).toBe(600); // 300 + 300
    expect(totals.depositTotal).toBe(1000); // 500 + 500
    expect(totals.grandTotal).toBe(1800); // 200 + 600 + 1000
  });

  it("updateQty and removeItem work on rent lines", () => {
    const a = addItem([], { productId: "p1", size: "M", color: "red", mode: "rent", qty: 1, price: 100, startDate: "2026-10-01", returnDate: "2026-10-03" });
    const key = cartKey(a[0]);
    const b = updateQty(a, key, 3);
    expect(b[0].qty).toBe(3);
    const c = removeItem(b, key);
    expect(c).toHaveLength(0);
  });
});
