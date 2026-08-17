import { describe, it, expect } from "vitest";
import Product from "./Product.js";

describe("Product model", () => {
  it("requires name, slug, and price", () => {
    const err = new Product({}).validateSync();
    expect(err.errors.name).toBeDefined();
    expect(err.errors.slug).toBeDefined();
    expect(err.errors.price).toBeDefined();
  });

  it("rejects a negative price", () => {
    const err = new Product({ name: "Tee", slug: "tee", price: -1 }).validateSync();
    expect(err.errors.price).toBeDefined();
  });

  it("defaults isActive to true and collections to empty arrays", () => {
    const p = new Product({ name: "Tee", slug: "tee", price: 100 });
    expect(p.isActive).toBe(true);
    expect(p.variants).toHaveLength(0);
    expect(p.images).toHaveLength(0);
  });

  it("declares a unique, lowercased slug", () => {
    expect(Product.schema.path("slug").options.unique).toBe(true);
    const p = new Product({ name: "Tee", slug: "Summer-Tee", price: 100 });
    expect(p.slug).toBe("summer-tee");
  });

  it("rejects a variant with negative stock or rentalStock", () => {
    const err = new Product({
      name: "Tee", slug: "tee", price: 100,
      variants: [{ size: "M", color: "black", stock: -5, rentalStock: 0 }],
    }).validateSync();
    expect(err.errors["variants.0.stock"]).toBeDefined();
    const err2 = new Product({
      name: "Tee", slug: "tee", price: 100,
      variants: [{ size: "M", color: "black", stock: 0, rentalStock: -1 }],
    }).validateSync();
    expect(err2.errors["variants.0.rentalStock"]).toBeDefined();
  });

  it("derives deduped sizes and colors from variants on validate", async () => {
    const p = new Product({
      name: "Tee",
      slug: "tee",
      price: 100,
      variants: [
        { size: "M", color: "black", stock: 3, rentalStock: 1 },
        { size: "L", color: "black", stock: 2, rentalStock: 1 },
        { size: "M", color: "white", stock: 1, rentalStock: 0 },
      ],
    });

    await p.validate();

    expect([...p.sizes].sort()).toEqual(["L", "M"]);
    expect([...p.colors].sort()).toEqual(["black", "white"]);
  });

  it("does not derive facets from variants missing a size or color", async () => {
    const p = new Product({
      name: "Tee",
      slug: "tee",
      price: 100,
      variants: [{ size: "", color: "", stock: 1, rentalStock: 0 }],
    });

    // The derive hook runs first (skipping the blank facets), then validation
    // rejects because size and color are required.
    await expect(p.validate()).rejects.toBeDefined();
    expect(p.sizes).toHaveLength(0);
    expect(p.colors).toHaveLength(0);
  });

  // --- Phase 8 ---
  it("defaults fulfillment to sale-only and new fields to empty", () => {
    const p = new Product({ name: "Tee", slug: "tee", price: 100 });
    expect(p.fulfillment).toMatchObject({ sale: true, rental: false });
    expect(p.occasion).toHaveLength(0);
    expect(p.ageGroup).toHaveLength(0);
    expect(p.badges).toHaveLength(0);
    expect(p.customAvailable).toBe(false);
  });

  it("requires rentalPricePerDay + securityDeposit when rental is enabled", async () => {
    const p = new Product({
      name: "Krishna", slug: "krishna", price: 899,
      fulfillment: { sale: false, rental: true },
      variants: [{ size: "M", color: "yellow", stock: 0, rentalStock: 2 }],
    });
    // validate() rejects (does not return) on failure once a pre-validate hook
    // calls invalidate(); assert the thrown ValidationError carries both fields.
    await expect(p.validate()).rejects.toMatchObject({
      errors: {
        rentalPricePerDay: expect.anything(),
        securityDeposit: expect.anything(),
      },
    });
  });

  it("accepts a valid rental product with price, deposit and rental stock", async () => {
    const p = new Product({
      name: "Krishna", slug: "krishna", price: 899,
      fulfillment: { sale: true, rental: true },
      rentalPricePerDay: 299, securityDeposit: 500,
      characterType: "mythological", occasion: ["school"], gender: "boys",
      ageGroup: ["4-6"], material: "satin", includedItems: ["flute"],
      badges: ["new"], customAvailable: true,
      variants: [{ size: "M", color: "yellow", stock: 5, rentalStock: 3 }],
    });
    expect(await p.validate()).toBeUndefined();
  });

  it("rejects an unknown gender enum value", () => {
    const err = new Product({
      name: "X", slug: "x", price: 100, gender: "martian",
    }).validateSync();
    expect(err.errors.gender).toBeDefined();
  });
});
