import { describe, it, expect, vi, beforeEach } from "vitest";

const { getSessionUserIdMock, createRazorpayOrderMock } = vi.hoisted(() => ({
  getSessionUserIdMock: vi.fn(async () => "user_1"),
  createRazorpayOrderMock: vi.fn(),
}));

vi.mock("@/lib/auth/session-callbacks.js", () => ({ getSessionUserId: getSessionUserIdMock }));
vi.mock("@/lib/payments/create-razorpay-order.js", () => ({ createRazorpayOrder: createRazorpayOrderMock }));

import { POST } from "./route.js";

function makeReq(body) {
  return { json: async () => body };
}

describe("POST /api/payment/create-order", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionUserIdMock.mockResolvedValue("user_1");
    process.env.RAZORPAY_KEY_ID = "key_test";
  });

  it("returns the razorpay order id and key for an authed user", async () => {
    createRazorpayOrderMock.mockResolvedValue({ ok: true, status: 200, razorpayOrderId: "rzp_o1" });
    const res = await POST(makeReq({ orderId: "order_1" }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.razorpayOrderId).toBe("rzp_o1");
    expect(data.razorpayKeyId).toBe("key_test");
  });

  it("returns 401 when not signed in", async () => {
    getSessionUserIdMock.mockResolvedValue(null);
    const res = await POST(makeReq({ orderId: "order_1" }));
    expect(res.status).toBe(401);
  });

  it("passes the create-order error status through", async () => {
    createRazorpayOrderMock.mockResolvedValue({ ok: false, status: 404, error: "not found" });
    const res = await POST(makeReq({ orderId: "order_1" }));
    expect(res.status).toBe(404);
  });
});