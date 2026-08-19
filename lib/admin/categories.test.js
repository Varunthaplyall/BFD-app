import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Category.js", () => ({ default: {} }));
vi.mock("../../models/Product.js", () => ({ default: {} }));

import * as cat from "./categories.js";

describe("validateCategoryInput", () => {
  it("requires a name", () => {
    const res = cat.validateCategoryInput({ name: "" });
    expect(res.ok).toBe(false);
    expect(res.errors).toContain("Name is required");
  });

  it("derives slug from name", () => {
    const res = cat.validateCategoryInput({ name: "Summer Wear" });
    expect(res.ok).toBe(true);
    expect(res.data.slug).toBe("summer-wear");
  });

  it("uses provided slug", () => {
    const res = cat.validateCategoryInput({ name: "X", slug: "Custom" });
    expect(res.data.slug).toBe("custom");
  });

  it("passes image through and defaults to empty", () => {
    const res = cat.validateCategoryInput({ name: "X", image: "  /images/occasion-diwali.png  " });
    expect(res.data.image).toBe("/images/occasion-diwali.png");
    const empty = cat.validateCategoryInput({ name: "X" });
    expect(empty.data.image).toBe("");
  });
});

describe("createCategory", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects duplicate slug with 409", async () => {
    const Category = (await import("../../models/Category.js")).default;
    Category.findOne = vi.fn(async () => ({ _id: "x" }));
    const res = await cat.createCategory({ name: "Tees" });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(409);
  });

  it("creates with 201", async () => {
    const Category = (await import("../../models/Category.js")).default;
    Category.findOne = vi.fn(async () => null);
    Category.create = vi.fn(async (data) => ({ _id: "64f000000000000000000005", ...data, toObject: () => ({ _id: "64f000000000000000000005", ...data }) }));
    const res = await cat.createCategory({ name: "Tees" });
    expect(res.ok).toBe(true);
    expect(res.status).toBe(201);
    expect(res.category.id).toBe("64f000000000000000000005");
  });
});

describe("deleteCategory", () => {
  beforeEach(() => vi.clearAllMocks());

  it("blocks deletion when products reference it", async () => {
    const Category = (await import("../../models/Category.js")).default;
    const Product = (await import("../../models/Product.js")).default;
    Product.countDocuments = vi.fn(async () => 3);
    const res = await cat.deleteCategory("cat1");
    expect(res.ok).toBe(false);
    expect(res.status).toBe(409);
    expect(res.errors[0]).toMatch(/3 product/);
  });

  it("deletes when no products reference it", async () => {
    const Category = (await import("../../models/Category.js")).default;
    const Product = (await import("../../models/Product.js")).default;
    Product.countDocuments = vi.fn(async () => 0);
    Category.findByIdAndDelete = vi.fn(async () => ({ _id: "cat1", toObject: () => ({ _id: "cat1" }) }));
    const res = await cat.deleteCategory("cat1");
    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);
  });
});
