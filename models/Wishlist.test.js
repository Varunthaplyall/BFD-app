import { describe, it, expect } from "vitest";
import Wishlist from "./Wishlist.js";

describe("Wishlist model", () => {
  it("requires a user and at least tracks items", () => {
    const err = new Wishlist({}).validateSync();
    expect(err.errors.user).toBeDefined();
  });

  it("defaults to an empty items array", () => {
    const w = new Wishlist({ user: "64f0000000000000000000a1" });
    expect(w.items).toEqual([]);
  });

  it("validates an item has productId", () => {
    const err = new Wishlist({ user: "64f0000000000000000000a1", items: [{ productId: "64f0000000000000000000b1" }] }).validateSync();
    expect(err).toBeUndefined();
  });
});
