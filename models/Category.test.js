import { describe, it, expect } from "vitest";
import Category from "./Category.js";

describe("Category model", () => {
  it("requires name and slug", () => {
    const err = new Category({}).validateSync();
    expect(err.errors.name).toBeDefined();
    expect(err.errors.slug).toBeDefined();
  });

  it("declares a unique, lowercased slug", () => {
    expect(Category.schema.path("slug").options.unique).toBe(true);
    const category = new Category({ name: "Shirts", slug: "Casual-Shirts" });
    expect(category.slug).toBe("casual-shirts");
  });
});
