import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ requireAdminApi: vi.fn() }));
vi.mock("@/models/CustomRequest.js", () => ({
  default: { findById: vi.fn() },
}));

import { PATCH } from "./route.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import CustomRequest from "@/models/CustomRequest.js";

function makeReq(body) {
  return { json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminApi.mockResolvedValue({ user: { id: "a1" }, response: null });
});

describe("PATCH /api/admin/custom-requests/[id]", () => {
  it("blocks non-admins with 403", async () => {
    requireAdminApi.mockResolvedValue({ user: null, response: { status: 403 } });
    const res = await PATCH(makeReq({ status: "Reviewing" }), { params: Promise.resolve({ id: "r1" }) });
    expect(res.status).toBe(403);
  });

  it("returns 404 when the request is missing", async () => {
    CustomRequest.findById.mockResolvedValue(null);
    const res = await PATCH(makeReq({ status: "Reviewing" }), { params: Promise.resolve({ id: "r1" }) });
    expect(res.status).toBe(404);
  });

  it("updates status and optional quotation/finalPrice", async () => {
    const save = vi.fn(async () => doc);
    const doc = { _id: "r1", status: "New", save };
    CustomRequest.findById.mockResolvedValue(doc);
    const res = await PATCH(
      makeReq({ status: "QuotationSent", quotation: "₹2000", finalPrice: 2000 }),
      { params: Promise.resolve({ id: "r1" }) }
    );
    expect(res.status).toBe(200);
    expect(doc.status).toBe("QuotationSent");
    expect(doc.quotation).toBe("₹2000");
    expect(doc.finalPrice).toBe(2000);
    expect(save).toHaveBeenCalled();
  });
});
