import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/session-callbacks.js", () => ({
  getSessionUserId: vi.fn(),
  requireAdminApi: vi.fn(async () => ({ user: null, response: { status: 403 } })),
}));

vi.mock("@/models/RentalReservation.js", () => ({ default: { find: vi.fn() } }));

import { GET } from "./route.js";
import { getSessionUserId, requireAdminApi } from "@/lib/auth/session-callbacks.js";
import RentalReservation from "@/models/RentalReservation.js";

beforeEach(() => {
  RentalReservation.find = vi.fn(() => ({
    sort: () => ({ lean: () => Promise.resolve([]) }),
  }));
  vi.clearAllMocks();
});

describe("GET /api/rentals", () => {
  it("returns 401 when not authenticated", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await GET(new Request("http://localhost/api/rentals"));
    expect(res.status).toBe(401);
  });

  it("returns only the user's own rentals for a normal user", async () => {
    getSessionUserId.mockResolvedValue("u1");
    const mine = [{ _id: "r1", user: "u1" }, { _id: "r2", user: "u1" }];
    RentalReservation.find = vi.fn(() => ({
      sort: () => ({ lean: () => Promise.resolve(mine) }),
    }));
    const res = await GET(new Request("http://localhost/api/rentals"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.rentals).toHaveLength(2);
    // the query must scope by user
    expect(RentalReservation.find).toHaveBeenCalledWith({ user: "u1" });
  });

  it("returns all rentals for an admin", async () => {
    getSessionUserId.mockResolvedValue("admin1");
    requireAdminApi.mockResolvedValue({ user: { id: "admin1", role: "admin" }, response: null });
    const all = [{ _id: "r1" }, { _id: "r2" }, { _id: "r3" }];
    RentalReservation.find = vi.fn(() => ({
      sort: () => ({ lean: () => Promise.resolve(all) }),
    }));
    const res = await GET(new Request("http://localhost/api/rentals"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.rentals).toHaveLength(3);
    // admin sees every reservation, not scoped to a single user
    expect(RentalReservation.find).toHaveBeenCalledWith({});
  });
});
