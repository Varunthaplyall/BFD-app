import { describe, it, expect } from "vitest";
import Review from "./Review.js";

const base = () => ({
  user: "64f0000000000000000000a1",
  product: "64f0000000000000000000b1",
  rating: 5,
  title: "Great",
  body: "Loved it",
});

describe("Review model", () => {
  it("requires user, product, rating", () => {
    const err = new Review({}).validateSync();
    expect(err.errors.user).toBeDefined();
    expect(err.errors.product).toBeDefined();
    expect(err.errors.rating).toBeDefined();
  });

  it("rejects rating outside 1-5", () => {
    const err = new Review({ ...base(), rating: 6 }).validateSync();
    expect(err.errors.rating).toBeDefined();
    const low = new Review({ ...base(), rating: 0 }).validateSync();
    expect(low.errors.rating).toBeDefined();
  });

  it("defaults status to Pending (moderation)", () => {
    const r = new Review(base());
    expect(r.status).toBe("Pending");
  });

  it("accepts a valid review", () => {
    const err = new Review(base()).validateSync();
    expect(err).toBeUndefined();
  });
});
