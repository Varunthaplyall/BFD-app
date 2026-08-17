import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ requireAdminApi: vi.fn() }));
vi.mock("@/models/RentalReservation.js", () => ({ default: { find: vi.fn() } }));

import { GET } from "./route.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import RentalReservation from "@/models/RentalReservation.js";

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminApi.mockResolvedValue({ user: { id: "a1" }, response: null });
});

describe("GET /api/admin/rentals/calendar", () => {
  it("blocks non-admins", async () => {
    requireAdminApi.mockResolvedValue({ user: null, response: { status: 403 } });
    expect((await GET({ url: "http://x/api/admin/rentals/calendar?month=2026-10" })).status).toBe(403);
  });

  it("returns reservations overlapping the month window", async () => {
    const rows = [{ _id: "r1", startDate: new Date("2026-10-05"), returnDate: new Date("2026-10-08") }];
    RentalReservation.find.mockReturnValue({ sort: () => ({ lean: () => Promise.resolve(rows) }) });
    const res = await GET({ url: "http://x/api/admin/rentals/calendar?month=2026-10" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.reservations).toHaveLength(1);
    expect(RentalReservation.find).toHaveBeenCalled();
  });
});
