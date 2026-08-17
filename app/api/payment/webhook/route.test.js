import { describe, it, expect, vi, beforeEach } from "vitest";

const { createHmacMock, timingSafeEqualMock } = vi.hoisted(() => {
  const digestResult = "valid_signature";
  const hmacObj = {
    update: vi.fn(() => ({
      digest: vi.fn(() => digestResult),
    })),
  };
  return {
    createHmacMock: vi.fn(() => hmacObj),
    timingSafeEqualMock: vi.fn((a, b) => a.length === b.length && a.toString("hex") === b.toString("hex")),
  };
});

vi.mock("crypto", () => ({
  default: {
    createHmac: createHmacMock,
    timingSafeEqual: timingSafeEqualMock,
  },
  createHmac: createHmacMock,
  timingSafeEqual: timingSafeEqualMock,
}));

vi.mock("@/lib/payments/verify-payment.js", () => ({ verifyPayment: vi.fn(async () => ({ ok: true })) }));

import { POST } from "./route.js";
import { verifyPayment } from "@/lib/payments/verify-payment.js";

const rawBody = JSON.stringify({
  event: "payment.captured",
  payload: { payment: { entity: { order_id: "rzp_o1", id: "pay_1" } } },
});

describe("POST /api/payment/webhook", () => {
  beforeEach(() => vi.clearAllMocks());

  it("verifies the signature header then confirms the payment", async () => {
    const res = await POST({
      text: async () => rawBody,
      headers: { get: (h) => (h === "x-razorpay-signature" ? "valid_signature" : null) },
    });
    expect(res.status).toBe(200);
    expect(verifyPayment).toHaveBeenCalledWith({
      razorpayOrderId: "rzp_o1",
      razorpayPaymentId: "pay_1",
      razorpaySignature: "valid_signature",
      alreadyVerified: true,
    });
  });

  it("rejects an invalid webhook signature", async () => {
    timingSafeEqualMock.mockReturnValue(false);
    const res = await POST({
      text: async () => rawBody,
      headers: { get: () => "bad" },
    });
    expect(res.status).toBe(400);
    expect(verifyPayment).not.toHaveBeenCalled();
  });

  it("ignores non-payment events", async () => {
    timingSafeEqualMock.mockReturnValue(true);
    const res = await POST({
      text: async () => JSON.stringify({ event: "refund.created", payload: {} }),
      headers: { get: () => "valid_signature" },
    });
    expect(res.status).toBe(200);
    expect(verifyPayment).not.toHaveBeenCalled();
  });
});