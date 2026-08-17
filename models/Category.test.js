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

  it("defaults kind to 'category' and parent to null", () => {
    const category = new Category({ name: "Shirts", slug: "shirts" });
    expect(category.kind).toBe("category");
    expect(category.parent).toBeNull();
  });

  it("accepts the character and occasion kinds", () => {
    const character = new Category({ name: "Krishna", slug: "krishna", kind: "character" });
    const occasion = new Category({ name: "School", slug: "school", kind: "occasion" });
    expect(character.validateSync()).toBeUndefined();
    expect(occasion.validateSync()).toBeUndefined();
  });

  it("rejects an unknown kind", () => {
    const err = new Category({ name: "X", slug: "x", kind: "vehicle" }).validateSync();
    expect(err.errors.kind).toBeDefined();
  });
});
