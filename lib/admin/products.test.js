import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock everything we don't own: db connection, both models.
vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Product.js", () => ({ default: {} }));
vi.mock("../../models/Category.js", () => ({ default: {} }));

import * as prod from "./products.js";

const baseProduct = {
  name: "Blue Tee",
  price: 499,
  category: "64f000000000000000000010",
  variants: [{ size: "M", color: "blue", stock: 5 }],
};

describe("slugify", () => {
  it("slugifies a name", () => {
    expect(prod.slugify("Men's Blue Tee!")).toBe("men-s-blue-tee");
  });
});

describe("validateProductInput", () => {
  it("passes valid input and derives slug", () => {
    const res = prod.validateProductInput(baseProduct);
    expect(res.ok).toBe(true);
    expect(res.data.slug).toBe("blue-tee");
  });

  it("uses provided slug when given", () => {
    const res = prod.validateProductInput({ ...baseProduct, slug: "custom-slug" });
    expect(res.ok).toBe(true);
    expect(res.data.slug).toBe("custom-slug");
  });

  it("requires a name", () => {
    const res = prod.validateProductInput({ ...baseProduct, name: "" });
    expect(res.ok).toBe(false);
    expect(res.errors).toContain("Name is required");
  });

  it("requires at least one variant", () => {
    const res = prod.validateProductInput({ ...baseProduct, variants: [] });
    expect(res.ok).toBe(false);
    expect(res.errors).toContain("At least one variant (size/color/stock) is required");
  });

  it("rejects negative price", () => {
    const res = prod.validateProductInput({ ...baseProduct, price: -1 });
    expect(res.ok).toBe(false);
    expect(res.errors).toContain("Price must be a non-negative number");
  });

  it("rejects duplicate size/color combos", () => {
    const res = prod.validateProductInput({
      ...baseProduct,
      variants: [
        { size: "M", color: "blue", stock: 1 },
        { size: "M", color: "blue", stock: 2 },
      ],
    });
    expect(res.ok).toBe(false);
    expect(res.errors).toContain("Duplicate variant: M/blue");
  });

  it("drops empty compareAtPrice string", () => {
    const res = prod.validateProductInput({ ...baseProduct, compareAtPrice: "" });
    expect(res.ok).toBe(true);
    expect(res.data.compareAtPrice).toBeUndefined();
  });
});

describe("serializeProduct", () => {
  it("serializes with string ids and safe fields", () => {
    const out = prod.serializeProduct({
      _id: "64f000000000000000000001",
      name: "X",
      slug: "x",
      description: "d",
      price: 10,
      compareAtPrice: 20,
      category: "64f000000000000000000002",
      variants: [{ size: "M", color: "red", stock: 3 }],
      sizes: ["M"],
      colors: ["red"],
      images: ["http://img"],
      isActive: true,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    });
    expect(out.id).toBe("64f000000000000000000001");
    expect(out.category).toBe("64f000000000000000000002");
    expect(out.compareAtPrice).toBe(20);
    expect(out.isActive).toBe(true);
  });
});

describe("createProduct", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects invalid input with 400", async () => {
    const res = await prod.createProduct({ name: "" });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(400);
  });

  it("rejects duplicate slug with 409", async () => {
    const Product = (await import("../../models/Product.js")).default;
    Product.findOne = vi.fn(async () => ({ _id: "x" }));
    const res = await prod.createProduct(baseProduct);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(409);
  });

  it("rejects unknown category with 400", async () => {
    const Product = (await import("../../models/Product.js")).default;
    const Category = (await import("../../models/Category.js")).default;
    Product.findOne = vi.fn(async () => null);
    Category.findById = vi.fn(async () => null);
    const res = await prod.createProduct(baseProduct);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(400);
    expect(res.errors).toContain("Selected category does not exist");
  });

  it("creates and returns 201", async () => {
    const Product = (await import("../../models/Product.js")).default;
    const Category = (await import("../../models/Category.js")).default;
    Product.findOne = vi.fn(async () => null);
    Category.findById = vi.fn(async () => ({ _id: "64f000000000000000000010" }));
    Product.create = vi.fn(async (data) => ({ _id: "64f000000000000000000099", ...data, toObject: () => ({ _id: "64f000000000000000000099", ...data }) }));
    const res = await prod.createProduct(baseProduct);
    expect(res.ok).toBe(true);
    expect(res.status).toBe(201);
    expect(res.product.id).toBe("64f000000000000000000099");
  });

  it("surfaces model errors", async () => {
    const Product = (await import("../../models/Product.js")).default;
    const Category = (await import("../../models/Category.js")).default;
    Product.findOne = vi.fn(async () => null);
    Category.findById = vi.fn(async () => ({ _id: "c" }));
    Product.create = vi.fn(async () => { throw new Error("boom"); });
    const res = await prod.createProduct(baseProduct);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(400);
    expect(res.errors).toContain("boom");
  });
});

describe("updateProduct", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects duplicate slug on other product", async () => {
    const Product = (await import("../../models/Product.js")).default;
    Product.findOne = vi.fn(async () => ({ _id: "other" }));
    const res = await prod.updateProduct("64f000000000000000000001", baseProduct);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(409);
  });

  it("returns 404 when product missing", async () => {
    const Product = (await import("../../models/Product.js")).default;
    const Category = (await import("../../models/Category.js")).default;
    Product.findOne = vi.fn(async () => null);
    Category.findById = vi.fn(async () => ({ _id: "c" }));
    Product.findByIdAndUpdate = vi.fn(async () => null);
    const res = await prod.updateProduct("64f000000000000000000001", baseProduct);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(404);
  });

  it("updates and returns 200", async () => {
    const Product = (await import("../../models/Product.js")).default;
    const Category = (await import("../../models/Category.js")).default;
    Product.findOne = vi.fn(async () => null);
    Category.findById = vi.fn(async () => ({ _id: "c" }));
    Product.findByIdAndUpdate = vi.fn(async (id, data) => ({ _id: id, ...data, toObject: () => ({ _id: id, ...data }) }));
    const res = await prod.updateProduct("64f000000000000000000001", baseProduct);
    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);
  });
});

describe("deleteProduct / setProductActive", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deleteProduct returns 404 when missing", async () => {
    const Product = (await import("../../models/Product.js")).default;
    Product.findByIdAndDelete = vi.fn(async () => null);
    const res = await prod.deleteProduct("missing");
    expect(res.ok).toBe(false);
    expect(res.status).toBe(404);
  });

  it("setProductActive returns 404 when missing", async () => {
    const Product = (await import("../../models/Product.js")).default;
    Product.findByIdAndUpdate = vi.fn(async () => null);
    const res = await prod.setProductActive("missing", false);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(404);
  });

  it("setProductActive toggles active", async () => {
    const Product = (await import("../../models/Product.js")).default;
    Product.findByIdAndUpdate = vi.fn(async (id, data) => ({ _id: id, ...data, toObject: () => ({ _id: id, ...data }) }));
    const res = await prod.setProductActive("id1", false);
    expect(res.ok).toBe(true);
    expect(res.product.isActive).toBe(false);
  });
});

describe("listAdminProducts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("builds search query and pagination", async () => {
    const Product = (await import("../../models/Product.js")).default;
    Product.find = vi.fn(() => ({
      sort: () => ({ skip: () => ({ limit: () => ({ lean: () => Promise.resolve([]) }) }) }),
      lean: () => Promise.resolve([]),
    }));
    Product.countDocuments = vi.fn(async () => 0);
    const res = await prod.listAdminProducts({ search: "tee", page: 2, pageSize: 5 });
    expect(res.page).toBe(2);
    expect(res.pageSize).toBe(5);
    expect(res.totalPages).toBe(0);
  });
});
