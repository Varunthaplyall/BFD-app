import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/session-callbacks.js", () => ({ getSessionUserId: vi.fn() }));
vi.mock("@/lib/rental/reserve.js", () => ({ reserveRental: vi.fn() }));

import { POST } from "./route.js";
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { reserveRental } from "@/lib/rental/reserve.js";

const body = (overrides = {}) =>
  JSON.stringify({
    items: [
      {
        productId: "64f0000000000000000000a1",
        variantId: "64f0000000000000000000a2",
        qty: 1,
      },
    ],
    startDate: "2026-10-01",
    returnDate: "2026-10-03",
    pickupMethod: "store",
    ...overrides,
  });

beforeEach(() => vi.clearAllMocks());

describe("POST /api/rentals/reserve", () => {
  it("returns 401 when not authenticated", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await POST(
      new Request("http://localhost/api/rentals/reserve", { method: "POST", body: body() })
    );
    expect(res.status).toBe(401);
  });

  it("returns 400 on invalid JSON", async () => {
    getSessionUserId.mockResolvedValue("u1");
    const res = await POST(
      new Request("http://localhost/api/rentals/reserve", {
        method: "POST",
        body: "not json",
      })
    );
    expect(res.status).toBe(400);
  });

  it("returns 400 with errors when reserveRental throws", async () => {
    getSessionUserId.mockResolvedValue("u1");
    reserveRental.mockRejectedValue(new Error("Insufficient rental stock for X: 0 available, 2 requested"));
    const res = await POST(
      new Request("http://localhost/api/rentals/reserve", { method: "POST", body: body() })
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.errors[0]).toMatch(/insufficient rental stock/i);
  });

  it("creates the reservation and returns it on success", async () => {
    getSessionUserId.mockResolvedValue("u1");
    const mockReservation = { _id: "64f0000000000000000000b1", total: 800 };
    reserveRental.mockResolvedValue(mockReservation);
    const res = await POST(
      new Request("http://localhost/api/rentals/reserve", { method: "POST", body: body() })
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.reservation._id).toBe("64f0000000000000000000b1");
    expect(reserveRental).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({
        items: expect.any(Array),
        startDate: expect.any(Date),
        returnDate: expect.any(Date),
      })
    );
  });
});
