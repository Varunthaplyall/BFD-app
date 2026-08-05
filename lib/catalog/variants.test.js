// lib/catalog/variants.test.js
import { describe, it, expect } from "vitest";
import { findVariant, isCombinationAvailable, isProductOutOfStock, stockLabel } from "./variants.js";

const product = {
  variants: [
    { size: "M", color: "black", stock: 3 },
    { size: "M", color: "white", stock: 0 },
    { size: "L", color: "black", stock: 10 },
  ],
};

describe("findVariant", () => {
  it("finds a matching variant", () => {
    expect(findVariant(product, "M", "black").stock).toBe(3);
  });
  it("returns undefined when no match", () => {
    expect(findVariant(product, "S", "black")).toBeUndefined();
  });
});

describe("isCombinationAvailable", () => {
  it("is true when the variant has stock", () => {
    expect(isCombinationAvailable(product, "M", "black")).toBe(true);
  });
  it("is false when the variant is out of stock", () => {
    expect(isCombinationAvailable(product, "M", "white")).toBe(false);
  });
  it("is false when the combination does not exist", () => {
    expect(isCombinationAvailable(product, "S", "black")).toBe(false);
  });
});

describe("isProductOutOfStock", () => {
  it("is false when any variant has stock", () => {
    expect(isProductOutOfStock(product)).toBe(false);
  });
  it("is true when all variants are zero", () => {
    expect(isProductOutOfStock({ variants: [{ size: "M", color: "black", stock: 0 }] })).toBe(true);
  });
  it("is true when there are no variants", () => {
    expect(isProductOutOfStock({ variants: [] })).toBe(true);
  });
});

describe("stockLabel", () => {
  it("labels out of stock", () => {
    expect(stockLabel(0)).toBe("Out of stock");
  });
  it("labels low stock with the count (<= threshold)", () => {
    expect(stockLabel(5)).toBe("Only 5 left");
    expect(stockLabel(1)).toBe("Only 1 left");
  });
  it("labels healthy stock", () => {
    expect(stockLabel(6)).toBe("In stock");
  });
});
