import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ requireAdminApi: vi.fn() }));
vi.mock("@/models/Review.js", () => ({ default: { findById: vi.fn() } }));

import { PATCH } from "./route.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import Review from "@/models/Review.js";

function req(body) {
  return { json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminApi.mockResolvedValue({ user: { id: "a1" }, response: null });
});

describe("PATCH /api/admin/reviews/[id]", () => {
  it("blocks non-admins", async () => {
    requireAdminApi.mockResolvedValue({ user: null, response: { status: 403 } });
    expect((await PATCH(req({ status: "Approved" }), { params: Promise.resolve({ id: "r1" }) })).status).toBe(403);
  });

  it("returns 404 when missing", async () => {
    Review.findById.mockResolvedValue(null);
    expect((await PATCH(req({ status: "Approved" }), { params: Promise.resolve({ id: "r1" }) })).status).toBe(404);
  });

  it("sets status to Approved", async () => {
    const save = vi.fn(async () => doc);
    const doc = { _id: "r1", status: "Pending", save };
    Review.findById.mockResolvedValue(doc);
    const res = await PATCH(req({ status: "Approved" }), { params: Promise.resolve({ id: "r1" }) });
    expect(res.status).toBe(200);
    expect(doc.status).toBe("Approved");
    expect(save).toHaveBeenCalled();
  });
});
