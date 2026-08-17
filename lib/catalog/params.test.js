import { describe, it, expect } from "vitest";
import { parseCatalogSearchParams, buildCatalogQuery } from "./params.js";

describe("parseCatalogSearchParams", () => {
  it("defaults sort to newest and page to 1 when absent", () => {
    expect(parseCatalogSearchParams({})).toEqual({ sort: "newest", page: 1 });
  });
  it("passes through valid string facets", () => {
    const r = parseCatalogSearchParams({ category: "shirts", size: "M", color: "black" });
    expect(r).toMatchObject({ category: "shirts", size: "M", color: "black" });
  });
  it("takes the first value when a param repeats", () => {
    expect(parseCatalogSearchParams({ size: ["M", "L"] }).size).toBe("M");
  });
  it("parses numeric prices and drops invalid/negative ones", () => {
    expect(parseCatalogSearchParams({ minPrice: "100", maxPrice: "abc" })).toMatchObject({ minPrice: 100 });
    expect(parseCatalogSearchParams({ minPrice: "-5" }).minPrice).toBeUndefined();
  });
  it("ignores empty and whitespace-only price params", () => {
    expect(parseCatalogSearchParams({ maxPrice: "" }).maxPrice).toBeUndefined();
    expect(parseCatalogSearchParams({ minPrice: "   " }).minPrice).toBeUndefined();
    expect(parseCatalogSearchParams({ minPrice: "100" }).minPrice).toBe(100);
  });
  it("falls back to default sort for unknown values", () => {
    expect(parseCatalogSearchParams({ sort: "bogus" }).sort).toBe("newest");
    expect(parseCatalogSearchParams({ sort: "price-asc" }).sort).toBe("price-asc");
  });
  it("clamps page to an integer >= 1", () => {
    expect(parseCatalogSearchParams({ page: "3" }).page).toBe(3);
    expect(parseCatalogSearchParams({ page: "0" }).page).toBe(1);
    expect(parseCatalogSearchParams({ page: "x" }).page).toBe(1);
  });
});

describe("buildCatalogQuery", () => {
  it("resets page to 1 when a filter changes", () => {
    const q = buildCatalogQuery({ category: "shirts", sort: "newest", page: 3 }, { size: "M" });
    expect(q).toBe("category=shirts&size=M");
  });
  it("keeps other params when only page changes", () => {
    const q = buildCatalogQuery({ category: "shirts", sort: "price-asc", page: 1 }, { page: 2 });
    expect(q).toBe("category=shirts&sort=price-asc&page=2");
  });
  it("omits default sort and page 1", () => {
    expect(buildCatalogQuery({ sort: "newest", page: 1 }, {})).toBe("");
  });
  it("removes a facet when set to null", () => {
    expect(buildCatalogQuery({ category: "shirts", sort: "newest", page: 1 }, { category: null })).toBe("");
  });
});

describe("parseCatalogSearchParams — Phase 8 facets", () => {
  it("parses valid mode/characterType/occasion/gender/ageGroup", () => {
    const r = parseCatalogSearchParams({
      mode: "rental",
      characterType: "mythological",
      occasion: "school",
      gender: "boys",
      ageGroup: "4-6",
    });
    expect(r).toMatchObject({
      mode: "rental",
      characterType: "mythological",
      occasion: "school",
      gender: "boys",
      ageGroup: "4-6",
    });
  });
  it("drops unknown enum values instead of storing them", () => {
    const r = parseCatalogSearchParams({
      mode: "lease",
      characterType: "wizard",
      occasion: "picnic",
      gender: "alien",
      ageGroup: "0-1",
    });
    expect(r.mode).toBeUndefined();
    expect(r.characterType).toBeUndefined();
    expect(r.occasion).toBeUndefined();
    expect(r.gender).toBeUndefined();
    expect(r.ageGroup).toBeUndefined();
  });
  it("round-trips Phase 8 facets through buildCatalogQuery", () => {
    const q = buildCatalogQuery(
      { category: "krishna", sort: "newest", page: 1 },
      { mode: "rental", ageGroup: "7-10" }
    );
    expect(q).toBe("category=krishna&mode=rental&ageGroup=7-10");
  });
});
