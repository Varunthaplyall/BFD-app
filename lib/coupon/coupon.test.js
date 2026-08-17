import { describe, it, expect } from "vitest";
import { computeCouponDiscount, isCouponApplicable } from "./coupon.js";

const pct = (over) => ({ type: "percentage", value: 10, minOrderValue: over ?? 0, maxDiscount: undefined });
const fixed = (v, over) => ({ type: "fixed", value: v, minOrderValue: over ?? 0 });

describe("computeCouponDiscount", () => {
  it("applies a percentage discount", () => {
    expect(computeCouponDiscount(pct(0), 1000)).toBe(100);
    expect(computeCouponDiscount(pct(0), 500)).toBe(50);
  });

  it("caps percentage at maxDiscount", () => {
    const c = { ...pct(0), maxDiscount: 80 };
    expect(computeCouponDiscount(c, 1000)).toBe(80);
  });

  it("applies a fixed discount, never below zero", () => {
    expect(computeCouponDiscount(fixed(100), 500)).toBe(100);
    expect(computeCouponDiscount(fixed(100), 50)).toBe(50);
  });
});

describe("isCouponApplicable", () => {
  it("is false when subtotal is below minOrderValue", () => {
    expect(isCouponApplicable(pct(1000), 500)).toBe(false);
  });
  it("is false when expired", () => {
    const c = { ...pct(0), expiresAt: new Date("2020-01-01") };
    expect(isCouponApplicable(c, 500)).toBe(false);
  });
  it("is true when all conditions met", () => {
    expect(isCouponApplicable(pct(100), 500)).toBe(true);
  });
});
