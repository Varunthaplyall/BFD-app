# Phase 2 — Storefront Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the customer-facing storefront — home, product catalog (filters + sort + pagination), and product detail (variant selector) — on a mock data layer whose API matches the future MongoDB queries.

**Architecture:** React Server Components read async `searchParams`/`params` and call a data-access module (`lib/catalog/products.js`). All catalog state lives in the URL query string; thin client components only rewrite the URL via `useRouter().replace`. All non-trivial logic (filter/sort/paginate, param parse/build, variant/stock resolution, currency) lives in pure, unit-tested `lib/` functions so components stay thin. Swapping mock→Mongo later rewrites only `products.js`/`categories.js`.

**Tech Stack:** Next.js 16 (App Router, plain JS), React 19, Tailwind v4, Vitest + React Testing Library, Playwright.

## Global Constraints

- **Plain JavaScript only** — no TypeScript, no `.ts`/`.tsx`.
- **Next.js 16:** `searchParams` and `params` are **Promises** — `await` them in async server components.
- **Mongoose/DB untouched:** Phase 2 uses mock data only; do not require `MONGODB_URI`.
- **Immutability:** pure functions return new arrays/objects; never mutate inputs (e.g., `[...arr].sort()`).
- **Prices are INR rupees** (Number); format with `Intl.NumberFormat("en-IN", ...)`.
- **Coverage bar 80%** on `lib/**` and `models/**` (Vitest v8 thresholds already configured). Push logic into `lib/` so it is counted; components/pages are validated by RTL + Playwright behavior tests.
- **No emojis in code.** Conventional Commits. Mobile-responsive by default (Tailwind).
- **Constants:** `PAGE_SIZE = 12`, `LOW_STOCK_THRESHOLD = 5`, `DEFAULT_SORT = "newest"`.
- **Never commit to `main`** — all work on `feat/phase2-storefront-core`.

---

## Task 1: Currency formatting util

**Files:**
- Create: `lib/format.js`
- Test: `lib/format.test.js`

**Interfaces:**
- Produces: `formatINR(amount: number): string` → e.g. `formatINR(1299)` === `"₹1,299"`

- [ ] **Step 1: Write the failing test**

```js
// lib/format.test.js
import { describe, it, expect } from "vitest";
import { formatINR } from "./format.js";

describe("formatINR", () => {
  it("formats a rupee amount with the INR symbol and Indian grouping", () => {
    expect(formatINR(1299)).toBe("₹1,299");
    expect(formatINR(150000)).toBe("₹1,50,000");
  });

  it("shows no paise (whole rupees only)", () => {
    expect(formatINR(499.5)).toBe("₹500");
  });

  it("formats zero", () => {
    expect(formatINR(0)).toBe("₹0");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/format.test.js`
Expected: FAIL — `formatINR` is not defined.

- [ ] **Step 3: Write minimal implementation**

```js
// lib/format.js
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

// Amounts are INR rupees (never paise). Rounds to whole rupees for display.
export function formatINR(amount) {
  return inr.format(amount);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/format.test.js`
Expected: PASS (3 tests). Note: `en-IN` currency output is `"₹1,299"`; if the ICU build renders a non-breaking space or `INR ` prefix, adjust the assertions to match the actual Node ICU output rather than changing the implementation.

- [ ] **Step 5: Commit**

```bash
git add lib/format.js lib/format.test.js
git commit -m "feat: add INR currency formatting util"
```

---

## Task 2: Catalog constants and pure query logic

**Files:**
- Create: `lib/catalog/constants.js`
- Create: `lib/catalog/query.js`
- Test: `lib/catalog/query.test.js`

**Interfaces:**
- Produces (`constants.js`): `PAGE_SIZE = 12`, `DEFAULT_SORT = "newest"`, `LOW_STOCK_THRESHOLD = 5`, `SORT_OPTIONS: {value,label}[]`, `SORT_VALUES: string[]`
- Produces (`query.js`):
  - `filterProducts(products, { category, size, color, minPrice, maxPrice }): Product[]`
  - `sortProducts(products, sort): Product[]` (new array)
  - `paginate(items, page, pageSize): { items, total, page, pageSize, totalPages }` (page clamped to `[1, totalPages]`)
- Product shape (mock, defined in Task 5): `{ id, name, slug, description, price, compareAtPrice?, category, variants:[{size,color,stock}], sizes:[], colors:[], images:[], isActive, createdAt }`

- [ ] **Step 1: Write the failing test**

```js
// lib/catalog/query.test.js
import { describe, it, expect } from "vitest";
import { filterProducts, sortProducts, paginate } from "./query.js";

const p = (over) => ({
  id: "x", name: "X", slug: "x", price: 100, category: "shirts",
  sizes: ["M"], colors: ["black"], variants: [{ size: "M", color: "black", stock: 1 }],
  images: [], isActive: true, createdAt: "2026-01-01T00:00:00.000Z", ...over,
});

describe("filterProducts", () => {
  const items = [
    p({ id: "1", slug: "a", category: "shirts", sizes: ["S", "M"], colors: ["black"], price: 100 }),
    p({ id: "2", slug: "b", category: "pants", sizes: ["L"], colors: ["blue"], price: 300 }),
    p({ id: "3", slug: "c", category: "shirts", sizes: ["M"], colors: ["white"], price: 500 }),
  ];

  it("returns all when no criteria given", () => {
    expect(filterProducts(items, {})).toHaveLength(3);
  });
  it("filters by category slug", () => {
    expect(filterProducts(items, { category: "shirts" }).map((x) => x.id)).toEqual(["1", "3"]);
  });
  it("filters by size present in sizes[]", () => {
    expect(filterProducts(items, { size: "M" }).map((x) => x.id)).toEqual(["1", "3"]);
  });
  it("filters by color present in colors[]", () => {
    expect(filterProducts(items, { color: "blue" }).map((x) => x.id)).toEqual(["2"]);
  });
  it("filters by price range inclusive", () => {
    expect(filterProducts(items, { minPrice: 100, maxPrice: 300 }).map((x) => x.id)).toEqual(["1", "2"]);
  });
  it("combines criteria with AND", () => {
    expect(filterProducts(items, { category: "shirts", maxPrice: 200 }).map((x) => x.id)).toEqual(["1"]);
  });
  it("does not mutate the input array", () => {
    const copy = [...items];
    filterProducts(items, { category: "shirts" });
    expect(items).toEqual(copy);
  });
});

describe("sortProducts", () => {
  const items = [
    p({ id: "1", price: 300, createdAt: "2026-01-01T00:00:00.000Z" }),
    p({ id: "2", price: 100, createdAt: "2026-01-03T00:00:00.000Z" }),
    p({ id: "3", price: 200, createdAt: "2026-01-02T00:00:00.000Z" }),
  ];
  it("sorts newest first by default/unknown", () => {
    expect(sortProducts(items, "newest").map((x) => x.id)).toEqual(["2", "3", "1"]);
    expect(sortProducts(items, "bogus").map((x) => x.id)).toEqual(["2", "3", "1"]);
  });
  it("sorts price ascending", () => {
    expect(sortProducts(items, "price-asc").map((x) => x.id)).toEqual(["2", "3", "1"]);
  });
  it("sorts price descending", () => {
    expect(sortProducts(items, "price-desc").map((x) => x.id)).toEqual(["1", "3", "2"]);
  });
  it("does not mutate the input array", () => {
    const copy = [...items];
    sortProducts(items, "price-asc");
    expect(items).toEqual(copy);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);
  it("returns the requested page slice and metadata", () => {
    const r = paginate(items, 2, 10);
    expect(r).toEqual({ items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], total: 25, page: 2, pageSize: 10, totalPages: 3 });
  });
  it("clamps page above range to the last page", () => {
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate(items, 99, 10).items).toEqual([21, 22, 23, 24, 25]);
  });
  it("clamps page below 1 to the first page", () => {
    expect(paginate(items, 0, 10).page).toBe(1);
  });
  it("reports totalPages 1 for an empty list", () => {
    const r = paginate([], 1, 10);
    expect(r).toEqual({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/catalog/query.test.js`
Expected: FAIL — modules not found.

- [ ] **Step 3: Write minimal implementation**

```js
// lib/catalog/constants.js
export const PAGE_SIZE = 12;
export const DEFAULT_SORT = "newest";
export const LOW_STOCK_THRESHOLD = 5;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

export const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);
```

```js
// lib/catalog/query.js
export function filterProducts(products, { category, size, color, minPrice, maxPrice } = {}) {
  return products.filter((product) => {
    if (category && product.category !== category) return false;
    if (size && !product.sizes.includes(size)) return false;
    if (color && !product.colors.includes(color)) return false;
    if (minPrice != null && product.price < minPrice) return false;
    if (maxPrice != null && product.price > maxPrice) return false;
    return true;
  });
}

export function sortProducts(products, sort) {
  const copy = [...products];
  switch (sort) {
    case "price-asc":
      return copy.sort((a, b) => a.price - b.price);
    case "price-desc":
      return copy.sort((a, b) => b.price - a.price);
    case "newest":
    default:
      return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
}

export function paginate(items, page, pageSize) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const clamped = Math.min(Math.max(1, page), totalPages);
  const start = (clamped - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    page: clamped,
    pageSize,
    totalPages,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/catalog/query.test.js`
Expected: PASS (all).

- [ ] **Step 5: Commit**

```bash
git add lib/catalog/constants.js lib/catalog/query.js lib/catalog/query.test.js
git commit -m "feat: add catalog constants and pure filter/sort/paginate logic"
```

---

## Task 3: Catalog param parsing and URL building

**Files:**
- Create: `lib/catalog/params.js`
- Test: `lib/catalog/params.test.js`

**Interfaces:**
- Consumes: `SORT_VALUES`, `DEFAULT_SORT` from `constants.js`
- Produces:
  - `parseCatalogSearchParams(searchParams): { category?, size?, color?, minPrice?, maxPrice?, sort, page }` — accepts Next's plain object (values `string | string[] | undefined`); returns a normalized object (`sort` always set, `page` always ≥ 1 integer).
  - `buildCatalogQuery(current, updates): string` — merges `updates` into `current`; any change other than `page` resets `page` to 1; omits empty values, `sort === DEFAULT_SORT`, and `page === 1`; returns a query string (no leading `?`).

- [ ] **Step 1: Write the failing test**

```js
// lib/catalog/params.test.js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/catalog/params.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```js
// lib/catalog/params.js
import { SORT_VALUES, DEFAULT_SORT } from "./constants.js";

const first = (v) => (Array.isArray(v) ? v[0] : v);

function toPrice(v) {
  const n = Number(first(v));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function toStr(v) {
  const s = first(v);
  return typeof s === "string" && s.length > 0 ? s : undefined;
}

export function parseCatalogSearchParams(searchParams = {}) {
  const sortRaw = first(searchParams.sort);
  const pageRaw = parseInt(first(searchParams.page), 10);
  const result = {
    category: toStr(searchParams.category),
    size: toStr(searchParams.size),
    color: toStr(searchParams.color),
    minPrice: toPrice(searchParams.minPrice),
    maxPrice: toPrice(searchParams.maxPrice),
    sort: SORT_VALUES.includes(sortRaw) ? sortRaw : DEFAULT_SORT,
    page: Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1,
  };
  // Drop undefined keys so equality checks and query building stay clean.
  Object.keys(result).forEach((k) => result[k] === undefined && delete result[k]);
  return result;
}

const FACET_KEYS = ["category", "size", "color", "minPrice", "maxPrice", "sort"];

export function buildCatalogQuery(current, updates) {
  const merged = { ...current, ...updates };
  if (!("page" in updates)) merged.page = 1;

  const sp = new URLSearchParams();
  for (const key of FACET_KEYS) {
    const value = merged[key];
    if (value == null || value === "") continue;
    if (key === "sort" && value === DEFAULT_SORT) continue;
    sp.set(key, String(value));
  }
  if (merged.page && merged.page !== 1) sp.set("page", String(merged.page));
  return sp.toString();
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/catalog/params.test.js`
Expected: PASS. (`URLSearchParams` preserves insertion order, so `FACET_KEYS` order then `page` yields the asserted strings.)

- [ ] **Step 5: Commit**

```bash
git add lib/catalog/params.js lib/catalog/params.test.js
git commit -m "feat: add catalog search-param parsing and URL building"
```

---

## Task 4: Variant and stock helpers

**Files:**
- Create: `lib/catalog/variants.js`
- Test: `lib/catalog/variants.test.js`

**Interfaces:**
- Consumes: `LOW_STOCK_THRESHOLD` from `constants.js`
- Produces:
  - `findVariant(product, size, color): variant | undefined`
  - `isCombinationAvailable(product, size, color): boolean` (variant exists with `stock > 0`)
  - `isProductOutOfStock(product): boolean` (no variant with `stock > 0`)
  - `stockLabel(stock): "Out of stock" | "Only N left" | "In stock"`

- [ ] **Step 1: Write the failing test**

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/catalog/variants.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```js
// lib/catalog/variants.js
import { LOW_STOCK_THRESHOLD } from "./constants.js";

export function findVariant(product, size, color) {
  return product.variants.find((v) => v.size === size && v.color === color);
}

export function isCombinationAvailable(product, size, color) {
  const variant = findVariant(product, size, color);
  return Boolean(variant && variant.stock > 0);
}

export function isProductOutOfStock(product) {
  return !product.variants.some((v) => v.stock > 0);
}

export function stockLabel(stock) {
  if (stock <= 0) return "Out of stock";
  if (stock <= LOW_STOCK_THRESHOLD) return `Only ${stock} left`;
  return "In stock";
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/catalog/variants.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/catalog/variants.js lib/catalog/variants.test.js
git commit -m "feat: add variant and stock helpers"
```

---

## Task 5: Mock data and data-access API

**Files:**
- Create: `lib/site.js` (site name/tagline used across UI)
- Create: `public/placeholders/p1.svg`, `p2.svg`, `p3.svg`, `p4.svg`
- Create: `lib/catalog/mock-data.js`
- Create: `lib/catalog/categories.js`
- Create: `lib/catalog/products.js`
- Test: `lib/catalog/products.test.js`

**Interfaces:**
- Consumes: `filterProducts`, `sortProducts`, `paginate` (query.js), `PAGE_SIZE` (constants.js)
- Produces:
  - `mock-data.js`: `mockCategories: {slug,name,description}[]`, `mockProducts: Product[]`
  - `categories.js`: `getCategories(): {slug,name,description}[]`
  - `products.js`:
    - `getProducts({category,size,color,minPrice,maxPrice,sort,page}): {items,total,page,pageSize,totalPages}` (active only)
    - `getProductBySlug(slug): Product | null` (active only)
    - `getFeaturedProducts(limit=8): Product[]` (newest active)
    - `getFilterFacets(): {categories:{slug,name}[], sizes:string[], colors:string[]}`
  - `site.js`: `SITE_NAME: string`, `SITE_TAGLINE: string`

- [ ] **Step 1: Create the site constants and placeholder SVGs (no test)**

```js
// lib/site.js
export const SITE_NAME = "Clothing Store";
export const SITE_TAGLINE = "Everyday styles, delivered across India.";
```

Create four simple placeholder images (distinct fills). `p1.svg` (repeat for p2/p3/p4 changing `fill`):

```svg
<!-- public/placeholders/p1.svg (p2:#e2e8f0, p3:#fee2e2, p4:#dcfce7) -->
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750">
  <rect width="600" height="750" fill="#dbeafe"/>
  <text x="300" y="375" font-family="sans-serif" font-size="28" fill="#475569" text-anchor="middle">Product image</text>
</svg>
```

- [ ] **Step 2: Write the failing test**

```js
// lib/catalog/products.test.js
import { describe, it, expect } from "vitest";
import { getProducts, getProductBySlug, getFeaturedProducts, getFilterFacets } from "./products.js";
import { getCategories } from "./categories.js";
import { mockProducts } from "./mock-data.js";
import { PAGE_SIZE } from "./constants.js";

describe("mock data", () => {
  it("has enough active products to exercise pagination (> PAGE_SIZE)", () => {
    expect(mockProducts.filter((p) => p.isActive).length).toBeGreaterThan(PAGE_SIZE);
  });
  it("keeps sizes/colors consistent with variants", () => {
    for (const p of mockProducts) {
      const sizes = new Set(p.variants.map((v) => v.size));
      const colors = new Set(p.variants.map((v) => v.color));
      expect(new Set(p.sizes)).toEqual(sizes);
      expect(new Set(p.colors)).toEqual(colors);
    }
  });
});

describe("getProducts", () => {
  it("returns the first page with pagination metadata", () => {
    const r = getProducts({ page: 1 });
    expect(r.pageSize).toBe(PAGE_SIZE);
    expect(r.items.length).toBeLessThanOrEqual(PAGE_SIZE);
    expect(r.total).toBe(mockProducts.filter((p) => p.isActive).length);
    expect(r.totalPages).toBeGreaterThanOrEqual(2);
  });
  it("excludes inactive products", () => {
    const r = getProducts({});
    expect(r.items.every((p) => p.isActive)).toBe(true);
  });
  it("applies filters", () => {
    const facets = getFilterFacets();
    const someCategory = facets.categories[0].slug;
    const r = getProducts({ category: someCategory });
    expect(r.items.every((p) => p.category === someCategory)).toBe(true);
  });
  it("applies price-asc sort", () => {
    const items = getProducts({ sort: "price-asc", page: 1 }).items;
    const prices = items.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});

describe("getProductBySlug", () => {
  it("returns an active product by slug", () => {
    const known = mockProducts.find((p) => p.isActive);
    expect(getProductBySlug(known.slug).id).toBe(known.id);
  });
  it("returns null for a missing slug", () => {
    expect(getProductBySlug("does-not-exist")).toBeNull();
  });
  it("returns null for an inactive product", () => {
    const inactive = mockProducts.find((p) => !p.isActive);
    expect(inactive).toBeDefined();
    expect(getProductBySlug(inactive.slug)).toBeNull();
  });
});

describe("getFeaturedProducts", () => {
  it("returns up to `limit` newest active products", () => {
    const r = getFeaturedProducts(4);
    expect(r.length).toBe(4);
    expect(r.every((p) => p.isActive)).toBe(true);
    const dates = r.map((p) => new Date(p.createdAt).getTime());
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });
});

describe("getFilterFacets", () => {
  it("returns categories, sizes, and colors present in active products", () => {
    const f = getFilterFacets();
    expect(f.categories.length).toBeGreaterThan(0);
    expect(f.sizes.length).toBeGreaterThan(0);
    expect(f.colors.length).toBeGreaterThan(0);
  });
});

describe("getCategories", () => {
  it("returns all categories with slug and name", () => {
    const cats = getCategories();
    expect(cats.length).toBeGreaterThan(0);
    expect(cats[0]).toHaveProperty("slug");
    expect(cats[0]).toHaveProperty("name");
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run lib/catalog/products.test.js`
Expected: FAIL — modules not found.

- [ ] **Step 4: Write the mock data**

Generate ~15 products from compact seed rows so the file stays readable and pagination has > 12 active items. Include: at least one inactive product, at least one with `compareAtPrice`, and at least one fully out-of-stock product.

```js
// lib/catalog/mock-data.js
export const mockCategories = [
  { slug: "t-shirts", name: "T-Shirts", description: "Everyday tees." },
  { slug: "shirts", name: "Shirts", description: "Casual and formal shirts." },
  { slug: "jeans", name: "Jeans", description: "Denim for every fit." },
  { slug: "jackets", name: "Jackets", description: "Layers for the cooler days." },
];

const IMAGES = ["/placeholders/p1.svg", "/placeholders/p2.svg", "/placeholders/p3.svg", "/placeholders/p4.svg"];
const BASE = new Date("2026-01-01T00:00:00.000Z").getTime();
const DAY = 86400000;

// seed: [name, category, price, compareAtPrice|null, variants, isActive?]
// variants: array of [size, color, stock]
const seed = [
  ["Classic Cotton Tee", "t-shirts", 799, 999, [["S", "black", 5], ["M", "black", 12], ["L", "black", 0], ["M", "white", 8]]],
  ["Oversized Tee", "t-shirts", 999, null, [["M", "white", 3], ["L", "white", 6]]],
  ["Graphic Print Tee", "t-shirts", 899, null, [["S", "navy", 0], ["M", "navy", 0], ["L", "navy", 0]]],
  ["Henley Tee", "t-shirts", 1099, 1299, [["M", "olive", 10], ["L", "olive", 4]]],
  ["Formal Shirt", "shirts", 1799, null, [["M", "white", 7], ["L", "white", 2], ["M", "blue", 9]]],
  ["Flannel Shirt", "shirts", 1999, 2499, [["M", "red", 5], ["L", "red", 5]]],
  ["Linen Shirt", "shirts", 2199, null, [["S", "beige", 4], ["M", "beige", 6]]],
  ["Denim Shirt", "shirts", 2099, null, [["M", "blue", 8], ["L", "blue", 3]]],
  ["Slim Fit Jeans", "jeans", 2499, 2999, [["30", "blue", 10], ["32", "blue", 6], ["34", "blue", 0]]],
  ["Straight Jeans", "jeans", 2299, null, [["32", "black", 5], ["34", "black", 7]]],
  ["Distressed Jeans", "jeans", 2699, null, [["30", "grey", 2], ["32", "grey", 4]]],
  ["Bomber Jacket", "jackets", 3499, 3999, [["M", "black", 6], ["L", "black", 3]]],
  ["Denim Jacket", "jackets", 3299, null, [["M", "blue", 5], ["L", "blue", 5]]],
  ["Puffer Jacket", "jackets", 3999, null, [["M", "navy", 4], ["L", "navy", 2]]],
  ["Discontinued Hoodie", "jackets", 1599, null, [["M", "grey", 5]], false],
];

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export const mockProducts = seed.map(([name, category, price, compareAtPrice, variantRows, isActive = true], i) => {
  const variants = variantRows.map(([size, color, stock]) => ({ size, color, stock }));
  return {
    id: String(i + 1),
    name,
    slug: slugify(name),
    description: `${name} - a wardrobe staple in a comfortable, durable fabric.`,
    price,
    ...(compareAtPrice ? { compareAtPrice } : {}),
    category,
    variants,
    sizes: [...new Set(variants.map((v) => v.size))],
    colors: [...new Set(variants.map((v) => v.color))],
    images: [IMAGES[i % IMAGES.length]],
    isActive,
    createdAt: new Date(BASE + i * DAY).toISOString(),
  };
});
```

- [ ] **Step 5: Write the data-access API**

```js
// lib/catalog/categories.js
import { mockCategories } from "./mock-data.js";

export function getCategories() {
  return mockCategories;
}
```

```js
// lib/catalog/products.js
import { mockProducts } from "./mock-data.js";
import { filterProducts, sortProducts, paginate } from "./query.js";
import { PAGE_SIZE } from "./constants.js";
import { getCategories } from "./categories.js";

const activeProducts = () => mockProducts.filter((p) => p.isActive);

export function getProducts({ category, size, color, minPrice, maxPrice, sort, page = 1 } = {}) {
  const filtered = filterProducts(activeProducts(), { category, size, color, minPrice, maxPrice });
  const sorted = sortProducts(filtered, sort);
  return paginate(sorted, page, PAGE_SIZE);
}

export function getProductBySlug(slug) {
  return activeProducts().find((p) => p.slug === slug) ?? null;
}

export function getFeaturedProducts(limit = 8) {
  return sortProducts(activeProducts(), "newest").slice(0, limit);
}

export function getFilterFacets() {
  const active = activeProducts();
  const categorySlugs = new Set(active.map((p) => p.category));
  const categories = getCategories().filter((c) => categorySlugs.has(c.slug)).map((c) => ({ slug: c.slug, name: c.name }));
  const sizes = [...new Set(active.flatMap((p) => p.sizes))];
  const colors = [...new Set(active.flatMap((p) => p.colors))];
  return { categories, sizes, colors };
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run lib/catalog/products.test.js`
Expected: PASS (all).

- [ ] **Step 7: Commit**

```bash
git add lib/site.js lib/catalog/mock-data.js lib/catalog/categories.js lib/catalog/products.js lib/catalog/products.test.js public/placeholders
git commit -m "feat: add catalog mock data and data-access API"
```

---

## Task 6: Shared layout, product card, and grid

**Files:**
- Create: `components/Header.js`, `components/Footer.js`, `components/ProductCard.js`, `components/ProductGrid.js`
- Modify: `app/layout.js` (wrap children with Header/Footer; keep metadata)
- Modify: `vitest.config.mjs` (add component/app test globs to `test.include`; coverage `include` unchanged)
- Test: `components/ProductCard.test.js`, `components/Header.test.js`

**Interfaces:**
- Consumes: `formatINR` (lib/format.js), `isProductOutOfStock` (lib/catalog/variants.js), `SITE_NAME` (lib/site.js)
- Produces: default exports `Header`, `Footer`, `ProductCard({ product })`, `ProductGrid({ products })`

- [ ] **Step 1: Extend Vitest config to discover component/app tests**

In `vitest.config.mjs`, change `test.include` to:

```js
    include: [
      "lib/**/*.test.js",
      "models/**/*.test.js",
      "components/**/*.test.js",
      "app/**/*.test.js",
    ],
```

Leave `coverage.include` as `["lib/**/*.js", "models/**/*.js"]` (logic stays counted; UI is behavior-tested).

- [ ] **Step 2: Write the failing tests**

```js
// components/ProductCard.test.js
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ProductCard from "./ProductCard.js";

const base = {
  id: "1", name: "Classic Tee", slug: "classic-tee", price: 799,
  images: ["/placeholders/p1.svg"], variants: [{ size: "M", color: "black", stock: 5 }],
};

describe("ProductCard", () => {
  it("renders name, formatted price, and a link to the detail page", () => {
    render(<ProductCard product={base} />);
    expect(screen.getByText("Classic Tee")).toBeInTheDocument();
    expect(screen.getByText("₹799")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/products/classic-tee");
  });

  it("shows a struck-through compareAtPrice when present", () => {
    render(<ProductCard product={{ ...base, compareAtPrice: 999 }} />);
    expect(screen.getByText("₹999")).toBeInTheDocument();
  });

  it("shows an out-of-stock badge when all variants are zero", () => {
    render(<ProductCard product={{ ...base, variants: [{ size: "M", color: "black", stock: 0 }] }} />);
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
  });
});
```

```js
// components/Header.test.js
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Header from "./Header.js";
import { SITE_NAME } from "../lib/site.js";

describe("Header", () => {
  it("links the site name home and exposes a Shop link", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: SITE_NAME })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /shop/i })).toHaveAttribute("href", "/products");
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run components/`
Expected: FAIL — components not found.

- [ ] **Step 4: Implement the components**

```js
// components/Header.js
import Link from "next/link";
import { SITE_NAME } from "../lib/site.js";

export default function Header() {
  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {SITE_NAME}
        </Link>
        <Link href="/products" className="text-sm font-medium hover:underline">
          Shop
        </Link>
      </nav>
    </header>
  );
}
```

```js
// components/Footer.js
import { SITE_NAME } from "../lib/site.js";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-black/10 py-8 text-center text-sm text-zinc-500 dark:border-white/15">
      <p>
        &copy; {new Date().getFullYear()} {SITE_NAME}
      </p>
    </footer>
  );
}
```

```js
// components/ProductCard.js
import Link from "next/link";
import Image from "next/image";
import { formatINR } from "../lib/format.js";
import { isProductOutOfStock } from "../lib/catalog/variants.js";

export default function ProductCard({ product }) {
  const outOfStock = isProductOutOfStock(product);
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform group-hover:scale-105"
        />
        {outOfStock && (
          <span className="absolute left-2 top-2 rounded bg-black/80 px-2 py-1 text-xs font-medium text-white">
            Out of stock
          </span>
        )}
      </div>
      <div className="mt-2">
        <h3 className="text-sm font-medium">{product.name}</h3>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm font-semibold">{formatINR(product.price)}</span>
          {product.compareAtPrice && (
            <span className="text-sm text-zinc-500 line-through">{formatINR(product.compareAtPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
```

```js
// components/ProductGrid.js
import ProductCard from "./ProductCard.js";

export default function ProductGrid({ products }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
```

- [ ] **Step 5: Wrap the root layout**

Modify `app/layout.js`: import `Header` and `Footer`, and render them around `{children}`. The body already has `min-h-full flex flex-col`; wrap children in a `<main className="flex-1">` so the footer sits at the bottom.

```js
// app/layout.js — body contents become:
import Header from "@/components/Header.js";
import Footer from "@/components/Footer.js";
// ...
      <body className="min-h-full flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
```

Note: the current `app/page.js` uses `flex flex-1`; after this change the page content lives inside `<main className="flex-1">`, so remove `flex-1` from `page.js`'s root (Task 9 rewrites the home page anyway).

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run components/`
Expected: PASS.

- [ ] **Step 7: Verify build**

Run: `npm run build`
Expected: compiles (the current placeholder home still renders inside the new layout).

- [ ] **Step 8: Commit**

```bash
git add components/ app/layout.js vitest.config.mjs
git commit -m "feat: add shared layout, product card, and grid"
```

---

## Task 7: Product catalog page

**Files:**
- Create: `app/products/page.js`
- Create: `app/products/loading.js`
- Create: `app/products/_components/FilterSidebar.js` (client)
- Create: `app/products/_components/SortControl.js` (client)
- Create: `app/products/_components/Pagination.js`
- Test: `app/products/_components/Pagination.test.js`

**Interfaces:**
- Consumes: `getProducts`, `getFilterFacets` (products.js), `parseCatalogSearchParams`, `buildCatalogQuery` (params.js), `SORT_OPTIONS` (constants.js), `ProductGrid` (components)
- Produces: `ProductsPage` (default async server component), `Pagination({ current, totalPages })`, `FilterSidebar({ facets, current })`, `SortControl({ current })`

- [ ] **Step 1: Write the failing test (Pagination href building)**

```js
// app/products/_components/Pagination.test.js
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Pagination from "./Pagination.js";

describe("Pagination", () => {
  it("renders nothing when there is a single page", () => {
    const { container } = render(<Pagination current={{ sort: "newest", page: 1 }} totalPages={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("builds page links that preserve filters and set the page", () => {
    render(<Pagination current={{ category: "shirts", sort: "price-asc", page: 1 }} totalPages={3} />);
    const page2 = screen.getByRole("link", { name: "2" });
    expect(page2).toHaveAttribute("href", "/products?category=shirts&sort=price-asc&page=2");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run app/products/_components/Pagination.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement Pagination (server-compatible, uses Link)**

```js
// app/products/_components/Pagination.js
import Link from "next/link";
import { buildCatalogQuery } from "@/lib/catalog/params.js";

export default function Pagination({ current, totalPages }) {
  if (totalPages <= 1) return null;
  const hrefFor = (page) => {
    const qs = buildCatalogQuery(current, { page });
    return qs ? `/products?${qs}` : "/products";
  };
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <nav className="mt-8 flex justify-center gap-2" aria-label="Pagination">
      {pages.map((page) => (
        <Link
          key={page}
          href={hrefFor(page)}
          aria-current={page === current.page ? "page" : undefined}
          className={`rounded border px-3 py-1 text-sm ${
            page === current.page ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-black/15 dark:border-white/20"
          }`}
        >
          {page}
        </Link>
      ))}
    </nav>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run app/products/_components/Pagination.test.js`
Expected: PASS.

- [ ] **Step 5: Implement the client filter and sort controls**

```js
// app/products/_components/SortControl.js
"use client";
import { useRouter, usePathname } from "next/navigation";
import { SORT_OPTIONS } from "@/lib/catalog/constants.js";
import { buildCatalogQuery } from "@/lib/catalog/params.js";

export default function SortControl({ current }) {
  const router = useRouter();
  const pathname = usePathname();
  const onChange = (e) => {
    const qs = buildCatalogQuery(current, { sort: e.target.value });
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Sort by</span>
      <select value={current.sort} onChange={onChange} className="rounded border border-black/15 px-2 py-1 dark:border-white/20 dark:bg-zinc-900">
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
```

```js
// app/products/_components/FilterSidebar.js
"use client";
import { useRouter, usePathname } from "next/navigation";
import { buildCatalogQuery } from "@/lib/catalog/params.js";

function FacetGroup({ title, options, selected, onPick }) {
  return (
    <div className="mb-6">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const value = typeof opt === "string" ? opt : opt.slug;
          const label = typeof opt === "string" ? opt : opt.name;
          const active = selected === value;
          return (
            <li key={value}>
              <button
                type="button"
                onClick={() => onPick(active ? null : value)}
                className={`rounded border px-3 py-1 text-sm ${active ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-black/15 dark:border-white/20"}`}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function FilterSidebar({ facets, current }) {
  const router = useRouter();
  const pathname = usePathname();
  const apply = (updates) => {
    const qs = buildCatalogQuery(current, updates);
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };
  const hasFilters = current.category || current.size || current.color || current.minPrice != null || current.maxPrice != null;
  return (
    <aside className="w-full sm:w-56 sm:shrink-0">
      <FacetGroup title="Category" options={facets.categories} selected={current.category} onPick={(v) => apply({ category: v })} />
      <FacetGroup title="Size" options={facets.sizes} selected={current.size} onPick={(v) => apply({ size: v })} />
      <FacetGroup title="Color" options={facets.colors} selected={current.color} onPick={(v) => apply({ color: v })} />
      {hasFilters && (
        <button type="button" onClick={() => apply({ category: null, size: null, color: null, minPrice: null, maxPrice: null })} className="text-sm underline">
          Clear filters
        </button>
      )}
    </aside>
  );
}
```

Note: price-range inputs are intentionally omitted from the UI in Phase 2 (the `minPrice`/`maxPrice` query params are still parsed and applied if present via URL); a price slider is a Phase 7 polish item. This keeps the sidebar to one cohesive client island.

- [ ] **Step 6: Implement the catalog page and loading skeleton**

```js
// app/products/page.js
import { getProducts, getFilterFacets } from "@/lib/catalog/products.js";
import { parseCatalogSearchParams } from "@/lib/catalog/params.js";
import ProductGrid from "@/components/ProductGrid.js";
import FilterSidebar from "./_components/FilterSidebar.js";
import SortControl from "./_components/SortControl.js";
import Pagination from "./_components/Pagination.js";

export const metadata = { title: "Shop" };

export default async function ProductsPage({ searchParams }) {
  const current = parseCatalogSearchParams(await searchParams);
  const facets = getFilterFacets();
  const { items, total, page, totalPages } = getProducts(current);
  const normalized = { ...current, page };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Shop</h1>
        <SortControl current={normalized} />
      </div>
      <div className="flex flex-col gap-8 sm:flex-row">
        <FilterSidebar facets={facets} current={normalized} />
        <div className="flex-1">
          {total === 0 ? (
            <p className="py-16 text-center text-zinc-500">No products match your filters.</p>
          ) : (
            <>
              <ProductGrid products={items} />
              <Pagination current={normalized} totalPages={totalPages} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
```

```js
// app/products/loading.js
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Verify build and manual smoke**

Run: `npm run build`
Expected: compiles; `/products` listed as a dynamic route (uses `searchParams`).

- [ ] **Step 8: Commit**

```bash
git add app/products/page.js app/products/loading.js app/products/_components/ 
git commit -m "feat: add product catalog page with filters, sort, and pagination"
```

---

## Task 8: Product detail page

**Files:**
- Create: `app/products/[slug]/page.js`
- Create: `app/products/[slug]/_components/VariantSelector.js` (client)
- Create: `app/products/[slug]/_components/AddToCartButton.js` (client)
- Test: `app/products/[slug]/_components/VariantSelector.test.js`

**Interfaces:**
- Consumes: `getProductBySlug` (products.js), `formatINR` (format.js), `findVariant`, `isCombinationAvailable`, `stockLabel` (variants.js)
- Produces: `ProductDetailPage` (default async server component), `generateMetadata`, `VariantSelector({ product })`, `AddToCartButton({ disabled })`

- [ ] **Step 1: Write the failing test**

```js
// app/products/[slug]/_components/VariantSelector.test.js
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import VariantSelector from "./VariantSelector.js";

const product = {
  name: "Tee",
  sizes: ["M", "L"],
  colors: ["black", "white"],
  variants: [
    { size: "M", color: "black", stock: 3 },
    { size: "M", color: "white", stock: 0 },
    { size: "L", color: "black", stock: 10 },
    { size: "L", color: "white", stock: 8 },
  ],
};

describe("VariantSelector", () => {
  it("keeps Add to Cart disabled (cart is a later phase)", () => {
    render(<VariantSelector product={product} />);
    expect(screen.getByRole("button", { name: /cart/i })).toBeDisabled();
  });

  it("shows the selected variant stock label", async () => {
    const user = userEvent.setup();
    render(<VariantSelector product={product} />);
    await user.click(screen.getByRole("button", { name: "M" }));
    await user.click(screen.getByRole("button", { name: "black" }));
    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
  });

  it("marks an out-of-stock combination as unavailable", async () => {
    const user = userEvent.setup();
    render(<VariantSelector product={product} />);
    await user.click(screen.getByRole("button", { name: "M" }));
    await user.click(screen.getByRole("button", { name: "white" }));
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run "app/products/[slug]/_components/VariantSelector.test.js"`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement AddToCartButton and VariantSelector**

```js
// app/products/[slug]/_components/AddToCartButton.js
"use client";

// Cart behavior lands in Phase 4. This renders the CTA in a disabled state so
// the page reads as complete; Phase 4 replaces `disabled` with the add action.
export default function AddToCartButton({ disabled = true }) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="mt-6 w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black"
    >
      Add to cart (coming soon)
    </button>
  );
}
```

```js
// app/products/[slug]/_components/VariantSelector.js
"use client";
import { useState } from "react";
import { findVariant, isCombinationAvailable, stockLabel } from "@/lib/catalog/variants.js";
import AddToCartButton from "./AddToCartButton.js";

function OptionButton({ label, active, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded border px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-black/20 dark:border-white/25"
      }`}
    >
      {label}
    </button>
  );
}

export default function VariantSelector({ product }) {
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(null);
  const selected = size && color ? findVariant(product, size, color) : undefined;
  const label = selected ? stockLabel(selected.stock) : null;

  return (
    <div className="mt-6">
      <div className="mb-4">
        <p className="mb-2 text-sm font-semibold">Size</p>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <OptionButton key={s} label={s} active={s === size} onClick={() => setSize(s)} />
          ))}
        </div>
      </div>
      <div className="mb-4">
        <p className="mb-2 text-sm font-semibold">Color</p>
        <div className="flex flex-wrap gap-2">
          {product.colors.map((c) => (
            <OptionButton
              key={c}
              label={c}
              active={c === color}
              disabled={Boolean(size) && !isCombinationAvailable(product, size, c)}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>
      {label && <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>}
      <AddToCartButton disabled />
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run "app/products/[slug]/_components/VariantSelector.test.js"`
Expected: PASS.

- [ ] **Step 5: Implement the detail page**

```js
// app/products/[slug]/page.js
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog/products.js";
import { getCategories } from "@/lib/catalog/categories.js";
import { formatINR } from "@/lib/format.js";
import VariantSelector from "./_components/VariantSelector.js";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  return { title: product ? product.name : "Product not found" };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const category = getCategories().find((c) => c.slug === product.category);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900">
        <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" priority />
      </div>
      <div>
        {category && (
          <Link href={`/products?category=${category.slug}`} className="text-sm text-zinc-500 hover:underline">
            {category.name}
          </Link>
        )}
        <h1 className="mt-1 text-2xl font-semibold">{product.name}</h1>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-xl font-semibold">{formatINR(product.price)}</span>
          {product.compareAtPrice && <span className="text-zinc-500 line-through">{formatINR(product.compareAtPrice)}</span>}
        </div>
        <p className="mt-4 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{product.description}</p>
        <VariantSelector product={product} />
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Verify build**

Run: `npm run build`
Expected: compiles; `/products/[slug]` present as a dynamic route.

- [ ] **Step 7: Commit**

```bash
git add "app/products/[slug]/"
git commit -m "feat: add product detail page with variant selector"
```

---

## Task 9: Home page

**Files:**
- Modify: `app/page.js` (replace placeholder)

**Interfaces:**
- Consumes: `getFeaturedProducts` (products.js), `getCategories` (categories.js), `ProductGrid` (components), `SITE_NAME`, `SITE_TAGLINE` (site.js)

- [ ] **Step 1: Replace the home page**

```js
// app/page.js
import Link from "next/link";
import { getFeaturedProducts } from "@/lib/catalog/products.js";
import { getCategories } from "@/lib/catalog/categories.js";
import ProductGrid from "@/components/ProductGrid.js";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site.js";

export default function Home() {
  const featured = getFeaturedProducts(8);
  const categories = getCategories();

  return (
    <div>
      <section className="border-b border-black/10 bg-zinc-50 dark:border-white/15 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{SITE_NAME}</h1>
          <p className="mx-auto mt-3 max-w-xl text-zinc-600 dark:text-zinc-400">{SITE_TAGLINE}</p>
          <Link href="/products" className="mt-6 inline-block rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black">
            Shop the catalog
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Featured</h2>
          <Link href="/products" className="text-sm hover:underline">View all</Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="mb-6 text-xl font-semibold">Shop by category</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.slug} href={`/products?category=${c.slug}`} className="rounded-lg border border-black/10 p-6 text-center text-sm font-medium hover:bg-zinc-50 dark:border-white/15 dark:hover:bg-zinc-900">
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Verify build and full unit suite**

Run: `npm run build && npm test`
Expected: build compiles; all unit tests pass.

- [ ] **Step 3: Commit**

```bash
git add app/page.js
git commit -m "feat: build home page with hero, featured products, and categories"
```

---

## Task 10: End-to-end coverage

**Files:**
- Modify: `e2e/home.spec.js` (replace the Phase 1 placeholder assertion)
- Create: `e2e/catalog.spec.js`
- Create: `e2e/product-detail.spec.js`

**Interfaces:**
- Consumes: the running app (Playwright `webServer` starts `npm run dev`); mock product "Slim Fit Jeans" (slug `slim-fit-jeans`, has an out-of-stock 34/blue variant) and category `t-shirts`.

- [ ] **Step 1: Update the home e2e**

```js
// e2e/home.spec.js
import { test, expect } from "@playwright/test";

test("home shows hero, featured products, and category links", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Shop the catalog" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Featured" })).toBeVisible();
  await page.getByRole("link", { name: "T-Shirts" }).click();
  await expect(page).toHaveURL(/\/products\?category=t-shirts/);
});
```

- [ ] **Step 2: Write the catalog e2e**

```js
// e2e/catalog.spec.js
import { test, expect } from "@playwright/test";

test("catalog filters by category via the sidebar", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  await page.getByRole("button", { name: "T-Shirts" }).click();
  await expect(page).toHaveURL(/category=t-shirts/);
});

test("catalog respects a category filter from the URL", async ({ page }) => {
  await page.goto("/products?category=jeans");
  await expect(page.getByRole("link", { name: /Slim Fit Jeans/ })).toBeVisible();
});

test("catalog sorts by price", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("combobox").selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
});
```

- [ ] **Step 3: Write the product detail e2e**

```js
// e2e/product-detail.spec.js
import { test, expect } from "@playwright/test";

test("detail page shows product info and a disabled add-to-cart", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await expect(page.getByRole("heading", { name: "Slim Fit Jeans" })).toBeVisible();
  await expect(page.getByRole("button", { name: /add to cart/i })).toBeDisabled();
});

test("selecting a variant shows its stock label", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await page.getByRole("button", { name: "30" }).click();
  await page.getByRole("button", { name: "blue" }).click();
  await expect(page.getByText(/in stock|only \d+ left/i)).toBeVisible();
});

test("unknown product returns 404", async ({ page }) => {
  const response = await page.goto("/products/nope-not-real");
  expect(response?.status()).toBe(404);
});
```

- [ ] **Step 4: Run e2e**

Run: `npm run test:e2e`
Expected: all specs pass. (If Chromium is not installed in the environment, run `npm run test:e2e:install` first.)

- [ ] **Step 5: Commit**

```bash
git add e2e/
git commit -m "test: add end-to-end coverage for storefront flows"
```

---

## Final verification (after all tasks)

- [ ] `npm run lint` — clean
- [ ] `npm test` — all unit tests pass
- [ ] `npm run test:coverage` — `lib/**` and `models/**` meet the 80% thresholds
- [ ] `npm run build` — compiles; routes `/`, `/products`, `/products/[slug]` present
- [ ] `npm run test:e2e` — storefront flows pass

Then use superpowers:finishing-a-development-branch to integrate.

---

## Self-Review

**Spec coverage:**
- Data-access seam (mock behind stable API) → Tasks 2–5. ✓
- RSC + URL-as-state → Task 7 (`ProductsPage` awaits `searchParams`; client controls call `router.replace`). ✓
- Filters (category/size/color/price) single-select → `filterProducts` (T2), `FilterSidebar` (T7); price via URL params only, noted. ✓
- Sort (newest/price-asc/price-desc) → `sortProducts` (T2), `SortControl` (T7). ✓
- Pagination (size 12, clamped) → `paginate` (T2), `Pagination` (T7). ✓
- Boundary validation → `parseCatalogSearchParams` (T3), `paginate` clamping (T2). ✓
- Empty state → Task 7 page. ✓
- Product detail + variant selector + per-variant stock + disabled CTA → Task 8. ✓
- `notFound()` on missing/inactive → Task 8 + `getProductBySlug` returns null for inactive (T5). ✓
- Home (hero + featured + categories) → Task 9. ✓
- Images (local placeholders), INR formatting, header/footer → Tasks 5, 1, 6. ✓
- Testing (unit + e2e) → every task's tests + Task 10. ✓
- Low-stock threshold `stock <= 5` → `stockLabel` (T4). ✓

**Placeholder scan:** No TBD/TODO; every code step has concrete code. Price-slider omission is an explicit, justified scope note, not a placeholder.

**Type/name consistency:** `getProducts`, `getProductBySlug`, `getFeaturedProducts`, `getFilterFacets`, `getCategories`, `parseCatalogSearchParams`, `buildCatalogQuery`, `filterProducts`, `sortProducts`, `paginate`, `findVariant`, `isCombinationAvailable`, `isProductOutOfStock`, `stockLabel`, `formatINR` — used consistently across producer/consumer blocks. `current` object shape (`{category?,size?,color?,minPrice?,maxPrice?,sort,page}`) is consistent between params, page, and controls.
