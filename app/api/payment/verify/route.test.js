import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/payments/verify-payment.js", () => ({ verifyPayment: vi.fn() }));

import { POST } from "./route.js";
import { verifyPayment } from "@/lib/payments/verify-payment.js";

describe("POST /api/payment/verify", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes the verified result through", async () => {
    verifyPayment.mockResolvedValue({ ok: true, status: 200 });
    const res = await POST({
      json: async () => ({ razorpayOrderId: "o", razorpayPaymentId: "p", razorpaySignature: "s" }),
    });
    expect(res.status).toBe(200);
    expect(verifyPayment).toHaveBeenCalledWith({
      razorpayOrderId: "o",
      razorpayPaymentId: "p",
      razorpaySignature: "s",
    });
  });

  it("returns the service error status", async () => {
    verifyPayment.mockResolvedValue({ ok: false, status: 400, error: "bad sig" });
    const res = await POST({ json: async () => ({}) });
    expect(res.status).toBe(400);
  });
});