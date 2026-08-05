// lib/catalog/query.test.js
import { describe, it, expect } from "vitest";
import { filterProducts, sortProducts, paginate } from "./query.js";

const p = (over) => ({
  id: "x", name: "X", slug: "x", price: 100, category: "shirts",
  sizes: ["M"], colors: ["black"], variants: [{ size: "M", color: "black", stock: 1 }],
  images: [], isActive: true, createdAt: "2026-01-01T00:00:00.000Z", ...over,
});

describe("filterProducts", () => {
  const items = [
    p({ id: "1", slug: "a", category: "shirts", sizes: ["S", "M"], colors: ["black"], price: 100 }),
    p({ id: "2", slug: "b", category: "pants", sizes: ["L"], colors: ["blue"], price: 300 }),
    p({ id: "3", slug: "c", category: "shirts", sizes: ["M"], colors: ["white"], price: 500 }),
  ];

  it("returns all when no criteria given", () => {
    expect(filterProducts(items, {})).toHaveLength(3);
  });
  it("filters by category slug", () => {
    expect(filterProducts(items, { category: "shirts" }).map((x) => x.id)).toEqual(["1", "3"]);
  });
  it("filters by size present in sizes[]", () => {
    expect(filterProducts(items, { size: "M" }).map((x) => x.id)).toEqual(["1", "3"]);
  });
  it("filters by color present in colors[]", () => {
    expect(filterProducts(items, { color: "blue" }).map((x) => x.id)).toEqual(["2"]);
  });
  it("filters by price range inclusive", () => {
    expect(filterProducts(items, { minPrice: 100, maxPrice: 300 }).map((x) => x.id)).toEqual(["1", "2"]);
  });
  it("combines criteria with AND", () => {
    expect(filterProducts(items, { category: "shirts", maxPrice: 200 }).map((x) => x.id)).toEqual(["1"]);
  });
  it("does not mutate the input array", () => {
    const copy = [...items];
    filterProducts(items, { category: "shirts" });
    expect(items).toEqual(copy);
  });
});

describe("sortProducts", () => {
  const items = [
    p({ id: "1", price: 300, createdAt: "2026-01-01T00:00:00.000Z" }),
    p({ id: "2", price: 100, createdAt: "2026-01-03T00:00:00.000Z" }),
    p({ id: "3", price: 200, createdAt: "2026-01-02T00:00:00.000Z" }),
  ];
  it("sorts newest first by default/unknown", () => {
    expect(sortProducts(items, "newest").map((x) => x.id)).toEqual(["2", "3", "1"]);
    expect(sortProducts(items, "bogus").map((x) => x.id)).toEqual(["2", "3", "1"]);
  });
  it("sorts price ascending", () => {
    expect(sortProducts(items, "price-asc").map((x) => x.id)).toEqual(["2", "3", "1"]);
  });
  it("sorts price descending", () => {
    expect(sortProducts(items, "price-desc").map((x) => x.id)).toEqual(["1", "3", "2"]);
  });
  it("does not mutate the input array", () => {
    const copy = [...items];
    sortProducts(items, "price-asc");
    expect(items).toEqual(copy);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);
  it("returns the requested page slice and metadata", () => {
    const r = paginate(items, 2, 10);
    expect(r).toEqual({ items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], total: 25, page: 2, pageSize: 10, totalPages: 3 });
  });
  it("clamps page above range to the last page", () => {
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate(items, 99, 10).items).toEqual([21, 22, 23, 24, 25]);
  });
  it("clamps page below 1 to the first page", () => {
    expect(paginate(items, 0, 10).page).toBe(1);
  });
  it("reports totalPages 1 for an empty list", () => {
    const r = paginate([], 1, 10);
    expect(r).toEqual({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 });
  });
});
