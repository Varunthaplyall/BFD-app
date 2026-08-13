import { describe, it, expect } from "vitest";
import { calculateSubtotal, calculateShipping, calculateTotal } from "./pricing.js";
import { SHIPPING_FEE, SHIPPING_FREE_THRESHOLD } from "./constants.js";

describe("calculateSubtotal", () => {
  it("sums price * qty", () => {
    expect(calculateSubtotal([{ price: 100, qty: 2 }, { price: 50, qty: 3 }])).toBe(350);
  });
  it("returns 0 for empty cart", () => {
    expect(calculateSubtotal([])).toBe(0);
  });
});

describe("calculateShipping", () => {
  it("charges fee below threshold", () => {
    expect(calculateShipping(SHIPPING_FREE_THRESHOLD - 1)).toBe(SHIPPING_FEE);
  });
  it("free at threshold", () => {
    expect(calculateShipping(SHIPPING_FREE_THRESHOLD)).toBe(0);
  });
  it("free above threshold", () => {
    expect(calculateShipping(SHIPPING_FREE_THRESHOLD + 1)).toBe(0);
  });
  it("free for 0 subtotal", () => {
    expect(calculateShipping(0)).toBe(SHIPPING_FEE);
  });
});

describe("calculateTotal", () => {
  it("adds subtotal + shipping", () => {
    expect(calculateTotal(500, 50)).toBe(550);
  });
  it("works when shipping is 0", () => {
    expect(calculateTotal(1000, 0)).toBe(1000);
  });
});