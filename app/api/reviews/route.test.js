import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ getSessionUserId: vi.fn() }));
vi.mock("@/models/Review.js", () => ({
  default: { create: vi.fn(), find: vi.fn() },
}));

import { POST, GET } from "./route.js";
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import Review from "@/models/Review.js";

function req(body) {
  return { json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUserId.mockResolvedValue("u1");
});

describe("POST /api/reviews", () => {
  it("rejects unauthenticated", async () => {
    getSessionUserId.mockResolvedValue(null);
    expect((await POST(req({ product: "p1", rating: 5 }))).status).toBe(401);
  });

  it("rejects missing rating/product", async () => {
    const res = await POST(req({ product: "p1" }));
    expect(res.status).toBe(400);
  });

  it("creates a pending review", async () => {
    Review.create.mockResolvedValue({ _id: "r1", status: "Pending" });
    const res = await POST(req({ product: "p1", rating: 5, title: "Nice" }));
    expect(res.status).toBe(201);
    expect(Review.create).toHaveBeenCalledWith(
      expect.objectContaining({ user: "u1", product: "p1", rating: 5, status: "Pending" })
    );
  });
});

describe("GET /api/reviews?product=", () => {
  it("returns only approved reviews for the product", async () => {
    const rows = [{ _id: "r1", rating: 5, status: "Approved" }];
    Review.find.mockReturnValue({ sort: () => ({ lean: () => Promise.resolve(rows) }) });
    const res = await GET({ url: "http://x/api/reviews?product=p1" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.reviews).toHaveLength(1);
    expect(Review.find).toHaveBeenCalledWith({ product: "p1", status: "Approved" });
  });
});
