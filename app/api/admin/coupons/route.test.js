import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ requireAdminApi: vi.fn() }));
vi.mock("@/models/Coupon.js", () => ({
  default: { find: vi.fn(), findById: vi.fn(), create: vi.fn() },
}));

import { GET, POST } from "./route.js";
import { PATCH, DELETE } from "./[id]/route.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import Coupon from "@/models/Coupon.js";

function req(body) {
  return { json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminApi.mockResolvedValue({ user: { id: "a1" }, response: null });
});

describe("admin coupons", () => {
  it("GET lists coupons", async () => {
    Coupon.find.mockReturnValue({ sort: () => ({ lean: () => Promise.resolve([{ code: "X" }]) }) });
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json()).coupons).toHaveLength(1);
  });

  it("POST creates a coupon", async () => {
    Coupon.create.mockResolvedValue({ _id: "c1", code: "DIWALI10" });
    const res = await POST(req({ code: "DIWALI10", type: "percentage", value: 10 }));
    expect(res.status).toBe(201);
    expect(Coupon.create).toHaveBeenCalledWith(expect.objectContaining({ code: "DIWALI10", type: "percentage", value: 10 }));
  });

  it("PATCH updates a coupon", async () => {
    const save = vi.fn(async () => doc);
    const doc = { _id: "c1", active: true, save };
    Coupon.findById.mockResolvedValue(doc);
    const res = await PATCH(req({ active: false }), { params: Promise.resolve({ id: "c1" }) });
    expect(res.status).toBe(200);
    expect(doc.active).toBe(false);
    expect(save).toHaveBeenCalled();
  });

  it("DELETE removes a coupon", async () => {
    Coupon.findById.mockResolvedValue({ _id: "c1", deleteOne: vi.fn(async () => {}) });
    const res = await DELETE(req({}), { params: Promise.resolve({ id: "c1" }) });
    expect(res.status).toBe(200);
  });
});
