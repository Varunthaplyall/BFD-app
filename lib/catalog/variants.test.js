// lib/catalog/variants.test.js
import { describe, it, expect } from "vitest";
import {
  findVariant, isCombinationAvailable, isProductOutOfStock, stockLabel,
  rentalStockFor, isRentalAvailable, totalRentalStock, isRentalOut,
} from "./variants.js";

const rentalProduct = {
  fulfillment: { sale: true, rental: true },
  rentalPricePerDay: 299,
  variants: [
    { size: "M", color: "black", stock: 3, rentalStock: 2 },
    { size: "L", color: "black", stock: 0, rentalStock: 1 },
  ],
};
const saleOnlyProduct = {
  fulfillment: { sale: true, rental: false },
  variants: [{ size: "M", color: "black", stock: 5, rentalStock: 0 }],
};
const rentalEmptyProduct = {
  fulfillment: { sale: false, rental: true },
  variants: [{ size: "M", color: "black", stock: 0, rentalStock: 0 }],
};

describe("sale-side helpers (unchanged behaviour)", () => {
  it("isCombinationAvailable checks sale stock", () => {
    expect(isCombinationAvailable(rentalProduct, "M", "black")).toBe(true);
    expect(isCombinationAvailable(rentalProduct, "L", "black")).toBe(false); // stock 0
  });
  it("isProductOutOfStock true only when every variant sale-stock is 0", () => {
    expect(isProductOutOfStock(rentalProduct)).toBe(false);
    expect(isProductOutOfStock(rentalEmptyProduct)).toBe(true);
  });
  it("stockLabel reads sale stock", () => {
    expect(stockLabel(0)).toBe("Out of stock");
    expect(stockLabel(3)).toBe("Only 3 left");
    expect(stockLabel(20)).toBe("In stock");
  });
});

describe("Phase 8 rental helpers", () => {
  it("rentalStockFor returns the variant's rental pool", () => {
    expect(rentalStockFor(rentalProduct, "M", "black")).toBe(2);
    expect(rentalStockFor(rentalProduct, "L", "black")).toBe(1);
    expect(rentalStockFor(rentalProduct, "XL", "black")).toBe(0);
  });
  it("isRentalAvailable false for a sale-only product", () => {
    expect(isRentalAvailable(saleOnlyProduct, "M", "black")).toBe(false);
  });
  it("isRentalAvailable true when rental enabled and pool > 0", () => {
    expect(isRentalAvailable(rentalProduct, "M", "black")).toBe(true);
    expect(isRentalAvailable(rentalEmptyProduct, "M", "black")).toBe(false);
  });
  it("totalRentalStock sums across variants", () => {
    expect(totalRentalStock(rentalProduct)).toBe(3);
    expect(totalRentalStock(saleOnlyProduct)).toBe(0);
  });
  it("isRentalOut true only when rental enabled and total pool is 0", () => {
    expect(isRentalOut(rentalEmptyProduct)).toBe(true);
    expect(isRentalOut(rentalProduct)).toBe(false);
    expect(isRentalOut(saleOnlyProduct)).toBe(false); // not a rental product
  });
});
