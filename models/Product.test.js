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

  it("rejects a variant with negative stock", () => {
    const err = new Product({
      name: "Tee",
      slug: "tee",
      price: 100,
      variants: [{ size: "M", color: "black", stock: -5 }],
    }).validateSync();
    expect(err.errors["variants.0.stock"]).toBeDefined();
  });

  it("derives deduped sizes and colors from variants on validate", async () => {
    const p = new Product({
      name: "Tee",
      slug: "tee",
      price: 100,
      variants: [
        { size: "M", color: "black", stock: 3 },
        { size: "L", color: "black", stock: 2 },
        { size: "M", color: "white", stock: 1 },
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
      variants: [{ size: "", color: "", stock: 1 }],
    });

    // The derive hook runs first (skipping the blank facets), then validation
    // rejects because size and color are required.
    await expect(p.validate()).rejects.toBeDefined();
    expect(p.sizes).toHaveLength(0);
    expect(p.colors).toHaveLength(0);
  });
});
