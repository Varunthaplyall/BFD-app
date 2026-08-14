import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route.js";

vi.mock("@/lib/auth/session-callbacks.js", () => ({ getSessionUserId: vi.fn() }));
vi.mock("@/lib/orders/create-order.js", () => ({ createOrder: vi.fn() }));
vi.mock("next-auth", () => ({ default: vi.fn((handler) => handler) }));

import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { createOrder } from "@/lib/orders/create-order.js";

describe("POST /api/orders", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 401 when no session user", async () => {
    getSessionUserId.mockResolvedValue(null);
    const req = new Request("http://localhost/api/orders", {
      method: "POST",
      body: JSON.stringify({
        items: [{ productId: "64f000000000000000000001", qty: 1, size: "M", color: "black" }],
        address: { name: "A", line1: "x", city: "y", state: "z", pincode: "560001", phone: "9876543210" },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.message).toBe("Unauthorized");
  });

  it("returns 400 when validation fails", async () => {
    getSessionUserId.mockResolvedValue("64f000000000000000000100");
    const req = new Request("http://localhost/api/orders", {
      method: "POST",
      body: JSON.stringify({ items: [], address: {} }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.errors).toContain("Cart is empty");
  });

  it("creates an order and returns it", async () => {
    getSessionUserId.mockResolvedValue("64f000000000000000000100");
    const mockOrder = { _id: "64f000000000000000000200", total: 450, paymentStatus: "pending" };
    createOrder.mockResolvedValue(mockOrder);
    const req = new Request("http://localhost/api/orders", {
      method: "POST",
      body: JSON.stringify({
        items: [{ productId: "64f000000000000000000001", qty: 1, size: "M", color: "black" }],
        address: { name: "A", line1: "x", city: "y", state: "z", pincode: "560001", phone: "9876543210" },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.order._id).toBe("64f000000000000000000200");
  });
});