import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ requireAdminApi: vi.fn() }));
vi.mock("@/models/CustomRequest.js", () => ({
  default: { find: vi.fn() },
}));

import { GET } from "./route.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import CustomRequest from "@/models/CustomRequest.js";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/admin/custom-requests", () => {
  it("blocks non-admins with 403", async () => {
    requireAdminApi.mockResolvedValue({ user: null, response: { status: 403 } });
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("returns the list for admins", async () => {
    requireAdminApi.mockResolvedValue({ user: { id: "a1" }, response: null });
    const rows = [{ _id: "r1", characterName: "Krishna", status: "New" }];
    CustomRequest.find.mockReturnValue({ sort: () => ({ lean: () => Promise.resolve(rows) }) });
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.requests).toHaveLength(1);
    expect(CustomRequest.find).toHaveBeenCalledWith({});
  });
});
