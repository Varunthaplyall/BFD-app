import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/session-callbacks.js", () => ({
  getSessionUserId: vi.fn(),
  requireAdminApi: vi.fn(),
}));
vi.mock("@/models/RentalReservation.js", () => ({ default: { findById: vi.fn() } }));

import { GET } from "./route.js";
import { getSessionUserId, requireAdminApi } from "@/lib/auth/session-callbacks.js";
import RentalReservation from "@/models/RentalReservation.js";

const PID_RE = /^[0-9a-fA-F]{24}$/;

beforeEach(() => vi.clearAllMocks());

describe("GET /api/rentals/[id]", () => {
  it("returns 401 when not authenticated", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await GET(new Request("http://localhost/api/rentals/r1"), { params: Promise.resolve({ id: "r1" }) });
    expect(res.status).toBe(401);
  });

  it("returns 404 when the reservation is missing", async () => {
    getSessionUserId.mockResolvedValue("u1");
    RentalReservation.findById = vi.fn(() => ({ lean: () => Promise.resolve(null) }));
    const res = await GET(new Request("http://localhost/api/rentals/rX"), { params: Promise.resolve({ id: "rX" }) });
    expect(res.status).toBe(404);
  });

  it("returns 403 when a non-owner non-admin accesses someone else's reservation", async () => {
    getSessionUserId.mockResolvedValue("u2");
    requireAdminApi.mockResolvedValue({ user: null, response: { status: 403 } });
    RentalReservation.findById = vi.fn(() => ({
      lean: () => Promise.resolve({ _id: "r1", user: "u1" }),
    }));
    const res = await GET(new Request("http://localhost/api/rentals/r1"), { params: Promise.resolve({ id: "r1" }) });
    expect(res.status).toBe(403);
  });

  it("returns the reservation for the owner", async () => {
    getSessionUserId.mockResolvedValue("u1");
    requireAdminApi.mockResolvedValue({ user: null, response: { status: 403 } });
    RentalReservation.findById = vi.fn(() => ({
      lean: () => Promise.resolve({ _id: "r1", user: "u1", total: 800 }),
    }));
    const res = await GET(new Request("http://localhost/api/rentals/r1"), { params: Promise.resolve({ id: "r1" }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.rental._id).toBe("r1");
  });

  it("returns the reservation for an admin regardless of owner", async () => {
    getSessionUserId.mockResolvedValue("admin1");
    requireAdminApi.mockResolvedValue({ user: { id: "admin1", role: "admin" }, response: null });
    RentalReservation.findById = vi.fn(() => ({
      lean: () => Promise.resolve({ _id: "r1", user: "u1", total: 800 }),
    }));
    const res = await GET(new Request("http://localhost/api/rentals/r1"), { params: Promise.resolve({ id: "r1" }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.rental._id).toBe("r1");
  });
});
