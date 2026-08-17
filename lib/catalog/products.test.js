import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Product.js", () => ({ default: { find: vi.fn() } }));
vi.mock("../../models/Category.js", () => ({ default: { find: vi.fn() } }));

import { getProducts, getProductBySlug, getFeaturedProducts, getFilterFacets } from "./products.js";
import { mockProducts } from "./mock-data.js";
import { PAGE_SIZE } from "./constants.js";
import Product from "../../models/Product.js";
import Category from "../../models/Category.js";

// 24-char hex id that String() leaves untouched, mirroring a lean ObjectId.
const id = (n) => `64f${String(n).padStart(21, "0")}`;

// A lean Product doc as Mongo returns it: populated category ref, Date createdAt.
const doc = (n, overrides = {}) => ({
  _id: id(n),
  name: `Product ${n}`,
  slug: `product-${n}`,
  description: "desc",
  price: 100 * n,
  category: { slug: "shirts" },
  variants: [{ size: "M", color: "black", stock: 5 }],
  sizes: ["M"],
  colors: ["black"],
  images: ["/placeholders/p1.svg"],
  isActive: true,
  createdAt: new Date(`2026-01-${String(n).padStart(2, "0")}T00:00:00.000Z`),
  ...overrides,
});

function mockFind(docs) {
  Product.find.mockReturnValue({ populate: () => ({ lean: async () => docs }) });
}

describe("seed data", () => {
  it("has enough active products to exercise pagination (> PAGE_SIZE)", () => {
    expect(mockProducts.filter((p) => p.isActive).length).toBeGreaterThan(PAGE_SIZE);
  });
  it("keeps sizes/colors consistent with variants", () => {
    for (const p of mockProducts) {
      expect(new Set(p.sizes)).toEqual(new Set(p.variants.map((v) => v.size)));
      expect(new Set(p.colors)).toEqual(new Set(p.variants.map((v) => v.color)));
    }
  });
  it("every rental product has a positive rental price + deposit + rental stock", () => {
    const rental = mockProducts.filter((p) => p.fulfillment.rental);
    expect(rental.length).toBeGreaterThan(0);
    for (const p of rental) {
      expect(p.rentalPricePerDay).toBeGreaterThan(0);
      expect(p.securityDeposit).toBeGreaterThan(0);
      expect(p.variants.some((v) => v.rentalStock > 0)).toBe(true);
    }
  });
});

describe("getProducts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries only active products and maps docs to the page shape", async () => {
    mockFind([doc(1), doc(2)]);
    const r = await getProducts({ page: 1, sort: "price-asc" });
    expect(Product.find).toHaveBeenCalledWith({ isActive: true });
    expect(r.pageSize).toBe(PAGE_SIZE);
    expect(r.total).toBe(2);
    expect(r.items[0].id).toBe(id(1));
    expect(r.items[0].category).toBe("shirts");
    expect(r.items[0].createdAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("applies category and price filters", async () => {
    mockFind([doc(1), { ...doc(2), category: { slug: "jeans" } }, { ...doc(3), price: 9999 }]);
    const r = await getProducts({ category: "shirts", minPrice: 50, maxPrice: 250 });
    expect(r.items.map((p) => p.id)).toEqual([id(1)]);
  });

  it("sorts by price ascending", async () => {
    mockFind([doc(3), doc(1), doc(2)]);
    const r = await getProducts({ sort: "price-asc" });
    expect(r.items.map((p) => p.id)).toEqual([id(1), id(2), id(3)]);
  });

  it("paginates and clamps the page", async () => {
    const docs = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => doc(i + 1));
    mockFind(docs);
    const page2 = await getProducts({ page: 2 });
    expect(page2.items.length).toBe(3);
    expect(page2.page).toBe(2);
    const over = await getProducts({ page: 99 });
    expect(over.page).toBe(over.totalPages);
  });

  it("exposes Phase 8 fields (fulfillment, rental price, rentalStock) on each item", async () => {
    mockFind([
      {
        ...doc(1),
        fulfillment: { sale: true, rental: true },
        rentalPricePerDay: 299,
        securityDeposit: 500,
        characterType: "mythological",
        occasion: ["school"],
        gender: "boys",
        ageGroup: ["4-6"],
        customAvailable: true,
        variants: [{ size: "M", color: "yellow", stock: 5, rentalStock: 3 }],
      },
    ]);
    const r = await getProducts({});
    const item = r.items[0];
    expect(item.fulfillment).toMatchObject({ sale: true, rental: true });
    expect(item.rentalPricePerDay).toBe(299);
    expect(item.securityDeposit).toBe(500);
    expect(item.characterType).toBe("mythological");
    expect(item.occasion).toEqual(["school"]);
    expect(item.gender).toBe("boys");
    expect(item.ageGroup).toEqual(["4-6"]);
    expect(item.customAvailable).toBe(true);
    expect(item.variants[0]).toMatchObject({ size: "M", stock: 5, rentalStock: 3 });
  });

  it("omits rental fields for sale-only products", async () => {
    mockFind([{ ...doc(2), fulfillment: { sale: true, rental: false } }]);
    const item = (await getProducts({})).items[0];
    expect(item.rentalPricePerDay).toBeUndefined();
    expect(item.securityDeposit).toBeUndefined();
  });
});

describe("getProductBySlug", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns a product by slug", async () => {
    mockFind([doc(1)]);
    const p = await getProductBySlug("product-1");
    expect(p?.id).toBe(id(1));
  });

  it("returns null for a missing slug", async () => {
    mockFind([doc(1)]);
    expect(await getProductBySlug("nope")).toBeNull();
  });
});

describe("getFeaturedProducts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns up to limit newest active products", async () => {
    mockFind([doc(1), doc(3), doc(2)]); // created Jan 1, 3, 2 — newest first
    const featured = await getFeaturedProducts(2);
    expect(featured.map((p) => p.id)).toEqual([id(3), id(2)]);
  });
});

describe("getFilterFacets", () => {
  beforeEach(() => vi.clearAllMocks());

  it("derives facets from active products and categories", async () => {
    mockFind([doc(1), { ...doc(2), category: { slug: "jeans" } }]);
    Category.find.mockReturnValue({
      sort: () => ({
        lean: async () => [
          { slug: "shirts", name: "Shirts", description: "x" },
          { slug: "jeans", name: "Jeans", description: "y" },
        ],
      }),
    });
    const f = await getFilterFacets();
    expect(f.categories.map((c) => c.slug).sort()).toEqual(["jeans", "shirts"]);
    expect(f.sizes).toEqual(["M"]);
    expect(f.colors).toEqual(["black"]);
  });
});