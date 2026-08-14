import { describe, it, expect, vi } from "vitest";

// Deterministic HMAC so the test does not depend on the real secret's output.
const FAKE_HMAC = "deadbeef".repeat(8);
const { createHmacMock, timingSafeEqualMock } = vi.hoisted(() => {
  const FAKE_HMAC_RESULT = { digest: vi.fn(() => "deadbeef".repeat(8)) };
  const createHmacMock = vi.fn(() => ({ update: vi.fn(() => FAKE_HMAC_RESULT) }));
  const timingSafeEqualMock = vi.fn((a, b) => a.length === b.length && a.toString("hex") === b.toString("hex"));
  return { createHmacMock, timingSafeEqualMock };
});
vi.mock("crypto", () => {
  return {
    default: { createHmac: createHmacMock, timingSafeEqual: timingSafeEqualMock },
    createHmac: createHmacMock,
    timingSafeEqual: timingSafeEqualMock,
  };
});

import { verifyPaymentSignature } from "./verify-signature.js";

describe("verifyPaymentSignature", () => {
  const base = {
    razorpayOrderId: "order_abc",
    razorpayPaymentId: "pay_xyz",
    razorpaySignature: FAKE_HMAC,
    secret: "test_secret",
  };

  it("returns true when the computed HMAC equals the provided signature", () => {
    expect(verifyPaymentSignature(base)).toBe(true);
  });

  it("returns false when the signature does not match", () => {
    expect(verifyPaymentSignature({ ...base, razorpaySignature: "wrong" })).toBe(false);
  });

  it("returns false when any field is missing", () => {
    expect(verifyPaymentSignature({ ...base, razorpayOrderId: "" })).toBe(false);
    expect(verifyPaymentSignature({ ...base, razorpayPaymentId: undefined })).toBe(false);
    expect(verifyPaymentSignature({ ...base, razorpaySignature: null })).toBe(false);
  });

  it("concatenates order and payment id with a pipe before hashing", async () => {
    const { createHmac } = await import("crypto");
    verifyPaymentSignature(base);
    const hmac = createHmac.mock.results[0].value;
    expect(hmac.update).toHaveBeenCalledWith("order_abc|pay_xyz");
  });
});
