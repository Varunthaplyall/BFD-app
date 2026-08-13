import { describe, it, expect } from "vitest";
import { validateAddress, validateCartItems } from "./validation.js";

describe("validateAddress", () => {
  const valid = {
    name: "Asha Sharma",
    line1: "12 MG Road",
    line2: "Near Metro",
    city: "Bangalore",
    state: "Karnataka",
    pincode: "560001",
    phone: "9876543210",
  };

  it("accepts a complete valid address", () => {
    expect(validateAddress(valid)).toEqual({ ok: true });
  });

  it("accepts address without optional line2", () => {
    const { line2, ...rest } = valid;
    expect(validateAddress(rest)).toEqual({ ok: true });
  });

  it("rejects missing required fields", () => {
    expect(validateAddress({})).toEqual({ ok: false, errors: expect.arrayContaining([expect.stringMatching(/name/i)]) });
  });

  it("rejects pincode that is not 6 digits", () => {
    expect(validateAddress({ ...valid, pincode: "12345" })).toEqual({ ok: false, errors: expect.arrayContaining([expect.stringMatching(/pincode/i)]) });
    expect(validateAddress({ ...valid, pincode: "abcdef" })).toEqual({ ok: false, errors: expect.arrayContaining([expect.stringMatching(/pincode/i)]) });
  });

  it("rejects phone that is not 10 digits", () => {
    expect(validateAddress({ ...valid, phone: "123" })).toEqual({ ok: false, errors: expect.arrayContaining([expect.stringMatching(/phone/i)]) });
    expect(validateAddress({ ...valid, phone: "98765432101" })).toEqual({ ok: false, errors: expect.arrayContaining([expect.stringMatching(/phone/i)]) });
  });

  it("collects all errors", () => {
    const r = validateAddress({ name: "", pincode: "1", phone: "2" });
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThanOrEqual(3);
  });
});

describe("validateCartItems", () => {
  it("rejects an empty cart", () => {
    expect(validateCartItems([])).toEqual({ ok: false, errors: ["Cart is empty"] });
  });

  it("accepts a non-empty cart", () => {
    expect(validateCartItems([{ qty: 1 }])).toEqual({ ok: true });
  });
});