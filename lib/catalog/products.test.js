// lib/catalog/products.test.js
import { describe, it, expect } from "vitest";
import { getProducts, getProductBySlug, getFeaturedProducts, getFilterFacets } from "./products.js";
import { getCategories } from "./categories.js";
import { mockProducts } from "./mock-data.js";
import { PAGE_SIZE } from "./constants.js";

describe("mock data", () => {
  it("has enough active products to exercise pagination (> PAGE_SIZE)", () => {
    expect(mockProducts.filter((p) => p.isActive).length).toBeGreaterThan(PAGE_SIZE);
  });
  it("keeps sizes/colors consistent with variants", () => {
    for (const p of mockProducts) {
      const sizes = new Set(p.variants.map((v) => v.size));
      const colors = new Set(p.variants.map((v) => v.color));
      expect(new Set(p.sizes)).toEqual(sizes);
      expect(new Set(p.colors)).toEqual(colors);
    }
  });
});

describe("getProducts", () => {
  it("returns the first page with pagination metadata", () => {
    const r = getProducts({ page: 1 });
    expect(r.pageSize).toBe(PAGE_SIZE);
    expect(r.items.length).toBeLessThanOrEqual(PAGE_SIZE);
    expect(r.total).toBe(mockProducts.filter((p) => p.isActive).length);
    expect(r.totalPages).toBeGreaterThanOrEqual(2);
  });
  it("excludes inactive products", () => {
    const r = getProducts({});
    expect(r.items.every((p) => p.isActive)).toBe(true);
  });
  it("applies filters", () => {
    const facets = getFilterFacets();
    const someCategory = facets.categories[0].slug;
    const r = getProducts({ category: someCategory });
    expect(r.items.every((p) => p.category === someCategory)).toBe(true);
  });
  it("applies price-asc sort", () => {
    const items = getProducts({ sort: "price-asc", page: 1 }).items;
    const prices = items.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});

describe("getProductBySlug", () => {
  it("returns an active product by slug", () => {
    const known = mockProducts.find((p) => p.isActive);
    expect(getProductBySlug(known.slug).id).toBe(known.id);
  });
  it("returns null for a missing slug", () => {
    expect(getProductBySlug("does-not-exist")).toBeNull();
  });
  it("returns null for an inactive product", () => {
    const inactive = mockProducts.find((p) => !p.isActive);
    expect(inactive).toBeDefined();
    expect(getProductBySlug(inactive.slug)).toBeNull();
  });
});

describe("getFeaturedProducts", () => {
  it("returns up to `limit` newest active products", () => {
    const r = getFeaturedProducts(4);
    expect(r.length).toBe(4);
    expect(r.every((p) => p.isActive)).toBe(true);
    const dates = r.map((p) => new Date(p.createdAt).getTime());
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });
});

describe("getFilterFacets", () => {
  it("returns categories, sizes, and colors present in active products", () => {
    const f = getFilterFacets();
    expect(f.categories.length).toBeGreaterThan(0);
    expect(f.sizes.length).toBeGreaterThan(0);
    expect(f.colors.length).toBeGreaterThan(0);
  });
});

describe("getCategories", () => {
  it("returns all categories with slug and name", () => {
    const cats = getCategories();
    expect(cats.length).toBeGreaterThan(0);
    expect(cats[0]).toHaveProperty("slug");
    expect(cats[0]).toHaveProperty("name");
  });
});
