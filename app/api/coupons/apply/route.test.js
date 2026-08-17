import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/models/Coupon.js", () => ({ default: { findOne: vi.fn() } }));
vi.mock("@/lib/coupon/coupon.js", () => ({ computeCouponDiscount: vi.fn(), isCouponApplicable: vi.fn() }));

import { POST } from "./route.js";
import Coupon from "@/models/Coupon.js";
import { computeCouponDiscount, isCouponApplicable } from "@/lib/coupon/coupon.js";

function req(body) {
  return { json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/coupons/apply", () => {
  it("returns 400 when code or subtotal missing", async () => {
    expect((await POST(req({}))).status).toBe(400);
  });

  it("returns 404 for an unknown coupon", async () => {
    Coupon.findOne.mockResolvedValue(null);
    const res = await POST(req({ code: "NOPE", subtotal: 1000 }));
    expect(res.status).toBe(404);
  });

  it("returns the discount for a valid, applicable coupon", async () => {
    const coupon = { code: "DIWALI10", type: "percentage", value: 10, active: true, minOrderValue: 0 };
    Coupon.findOne.mockResolvedValue(coupon);
    isCouponApplicable.mockReturnValue(true);
    computeCouponDiscount.mockReturnValue(100);
    const res = await POST(req({ code: "DIWALI10", subtotal: 1000 }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.discount).toBe(100);
  });

  it("returns 0 discount when not applicable", async () => {
    const coupon = { code: "DIWALI10", type: "percentage", value: 10, active: true, minOrderValue: 5000 };
    Coupon.findOne.mockResolvedValue(coupon);
    isCouponApplicable.mockReturnValue(false);
    const res = await POST(req({ code: "DIWALI10", subtotal: 1000 }));
    const json = await res.json();
    expect(json.discount).toBe(0);
  });
});
