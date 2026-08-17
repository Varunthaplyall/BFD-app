import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ getSessionUserId: vi.fn() }));
vi.mock("@/models/Wishlist.js", () => ({
  default: { findOne: vi.fn(), findOneAndUpdate: vi.fn() },
}));

import { GET, POST, DELETE } from "./route.js";
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import Wishlist from "@/models/Wishlist.js";

function req(body) {
  return { json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUserId.mockResolvedValue("u1");
  Wishlist.findOne.mockResolvedValue(null);
  Wishlist.findOneAndUpdate.mockResolvedValue({ _id: "w1", items: [{ productId: "p1" }] });
});

describe("wishlist API", () => {
  it("GET returns the user's wishlist", async () => {
    Wishlist.findOne.mockResolvedValue({ _id: "w1", items: [{ productId: "p1" }] });
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.items).toHaveLength(1);
  });

  it("POST adds a product to the wishlist", async () => {
    const res = await POST(req({ productId: "p1", name: "Krishna", slug: "krishna", image: "x", price: 100 }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.items).toHaveLength(1);
    expect(Wishlist.findOneAndUpdate).toHaveBeenCalled();
  });

  it("DELETE removes a product from the wishlist", async () => {
    const res = await DELETE(req({ productId: "p1" }));
    expect(res.status).toBe(200);
    expect(Wishlist.findOneAndUpdate).toHaveBeenCalledWith(
      { user: "u1" },
      { $pull: { items: { productId: "p1" } } },
      expect.any(Object)
    );
  });

  it("blocks unauthenticated access", async () => {
    getSessionUserId.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect((await POST(req({ productId: "p1" }))).status).toBe(401);
    expect((await DELETE(req({ productId: "p1" }))).status).toBe(401);
  });
});
