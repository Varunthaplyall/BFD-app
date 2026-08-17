import { describe, it, expect } from "vitest";
import Coupon from "./Coupon.js";

const base = () => ({
  code: "DIWALI10",
  type: "percentage",
  value: 10,
  active: true,
});

describe("Coupon model", () => {
  it("requires code, type, value", () => {
    const err = new Coupon({}).validateSync();
    expect(err.errors.code).toBeDefined();
    expect(err.errors.type).toBeDefined();
    expect(err.errors.value).toBeDefined();
  });

  it("rejects an unknown type", () => {
    const err = new Coupon({ ...base(), type: "bogus" }).validateSync();
    expect(err.errors.type).toBeDefined();
  });

  it("rejects percentage > 100", () => {
    const err = new Coupon({ ...base(), value: 150 }).validateSync();
    expect(err).toBeDefined();
  });

  it("accepts a valid coupon", () => {
    expect(new Coupon(base()).validateSync()).toBeUndefined();
  });
});
