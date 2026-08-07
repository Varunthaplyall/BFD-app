# Phase 4 — Cart & Checkout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the cart (add/remove/update, localStorage-persisted), a sign-in-gated checkout flow with a shipping-address form, and real DB order creation (`POST /api/orders`) — no payments yet.

**Architecture:** First the storefront catalog moves off mock data onto real Mongo documents (the swap Phase 2 deferred) so orders can reference real `Product` docs. Then a React Context + `useReducer` cart persists to `localStorage` and is consumed by the add-to-cart button, a header badge, the `/cart` page, and checkout. Order creation is server-authoritative: the API resolves products from the DB, validates variant stock, prices from DB (never the client), and writes an `Order` with `paymentStatus: "pending"`.

**Tech Stack:** Next.js 16.3 (App Router, plain JS), Tailwind v4, Mongoose, Auth.js v5, Vitest + RTL, Playwright. No new runtime dependencies.

## Global Constraints

- Plain JavaScript everywhere — no TypeScript. JSX lives in `.js` files (vitest `oxc.lang: "jsx"` already set).
- Path alias `@/*` → repo root (jsconfig.json + vitest alias already set).
- Next.js 16: route protection file is `proxy.js` at project root exporting `proxy`. `searchParams` is a Promise — `await searchParams`.
- Coverage gate (80% stmts/branches/fns/lines) applies only to `lib/**` and `models/**` (vitest config). `components/**` and `app/**` are tested for behavior but not coverage-gated.
- TDD: write the failing test first, run it to see it fail, implement, run to see it pass, commit.
- Conventional Commits, atomic, one logical change per commit, **no `Co-Authored-By` trailer** (repo convention).
- Mock only things you do not own: `next-auth/*`, `next/navigation`, Mongoose models + `lib/db.js`, `global.fetch`. Never mock the code under test.
- No emojis in the codebase.
- `MONGODB_URI` is required (`.env.local`) for the seed and e2e. `node --env-file=.env.local` loads env for the seed script (Node ≥ 20.6; this repo runs v22).
- After Task 2 the catalog reads Mongo: run `npm run seed` before `npm run dev`; e2e auto-seeds via the `pretest:e2e` hook.
- Design doc: `docs/superpowers/specs/2026-08-07-phase4-cart-checkout-design.md` (committed). Read it for rationale before implementing.

---

### Task 1: Seed Products and Categories into MongoDB

**Files:**
- Create: `scripts/seed.js`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes: `connectToDatabase` from `@/lib/db.js`; `Category`/`Product` Mongoose models; seed rows from `@/lib/catalog/mock-data.js` (`mockCategories`, `mockProducts`).
- Produces: `npm run seed` — idempotently upserts all categories and products (matched by `slug`). `npm run pretest:e2e` runs it automatically before Playwright (npm `pre<name>` hook).

- [ ] **Step 1: Write the seed script**

Create `scripts/seed.js`:

```js
// scripts/seed.js
// Idempotent catalog seed: upserts every category and product from the shared
// seed dataset (lib/catalog/mock-data.js) into Mongo. Safe to re-run — matches
// by slug and overwrites in place. Runs via `npm run seed`; Playwright e2e
// triggers it automatically through the pretest:e2e hook.
import { connectToDatabase } from "../lib/db.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { mockCategories, mockProducts } from "../lib/catalog/mock-data.js";

async function seed() {
  await connectToDatabase();

  const categoryBySlug = new Map();
  for (const c of mockCategories) {
    const doc = await Category.findOneAndUpdate(
      { slug: c.slug },
      { $set: { name: c.name, description: c.description } },
      { upsert: true, new: true, runValidators: true }
    );
    categoryBySlug.set(c.slug, doc._id);
  }

  for (const p of mockProducts) {
    const set = {
      name: p.name,
      description: p.description,
      price: p.price,
      category: categoryBySlug.get(p.category),
      variants: p.variants,
      sizes: p.sizes,
      colors: p.colors,
      images: p.images,
      isActive: p.isActive,
      createdAt: new Date(p.createdAt),
    };
    // compareAtPrice is optional in the seed; omit the key when absent so the
    // stored doc has no null/undefined compareAtPrice.
    if (p.compareAtPrice != null) set.compareAtPrice = p.compareAtPrice;

    await Product.findOneAndUpdate(
      { slug: p.slug },
      { $set: set },
      { upsert: true, new: true, runValidators: true }
    );
  }

  console.log(`Seeded ${mockCategories.length} categories and ${mockProducts.length} products.`);
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  });
```

Notes:
- `runValidators: true` so price/variant constraints run on upsert. `sizes`/`colors` are written explicitly because `findOneAndUpdate` does not run the `Product` `pre("validate")` hook that derives them.
- `createdAt` is carried over from the seed (Mongoose timestamps honors an explicit `createdAt` on insert) so the "newest" sort stays deterministic.
- `sizes`/`colors`/`variants`/`images` are plain arrays; the mock data already derives `sizes`/`colors` from `variants`.

- [ ] **Step 2: Add npm scripts**

In `package.json` `scripts`, add:

```json
"seed": "node --env-file=.env.local scripts/seed.js",
"pretest:e2e": "npm run seed"
```

- [ ] **Step 3: Run the seed and verify idempotency**

Run: `npm run seed`
Expected: prints `Seeded 4 categories and 15 products.` and exits 0.

Run: `npm run seed` again
Expected: identical output, no errors (second run upserts in place).

Verify the DB counts with an ESM one-liner:

```bash
node --env-file=.env.local --input-type=module -e "import { connectToDatabase } from './lib/db.js'; import Product from './models/Product.js'; import Category from './models/Category.js'; await connectToDatabase(); console.log('products', await Product.countDocuments()); console.log('categories', await Category.countDocuments()); process.exit(0);"
```

Expected: `products 15` and `categories 4`.

- [ ] **Step 4: Commit**

```bash
git add scripts/seed.js package.json
git commit -m "feat: seed products and categories into MongoDB"
```

---

### Task 2: Switch Catalog Data Layer to MongoDB

**Files:**
- Modify: `lib/catalog/products.js` (full rewrite)
- Modify: `lib/catalog/categories.js` (full rewrite)
- Modify: `app/page.js`
- Modify: `app/products/page.js`
- Modify: `app/products/[slug]/page.js`
- Test: `lib/catalog/products.test.js` (full rewrite)
- Create: `lib/catalog/categories.test.js`

**Interfaces:**
- Consumes: `connectToDatabase` from `@/lib/db.js`; `Product`/`Category` models; the unchanged pure helpers in `lib/catalog/query.js` (`filterProducts`, `sortProducts`, `paginate`); `PAGE_SIZE` from `./constants.js`.
- Produces — same outward API, **now async** (every function returns a Promise):
  - `getProducts({ category, size, color, minPrice, maxPrice, sort, page }) → Promise<{ items, total, page, pageSize, totalPages }>`
  - `getProductBySlug(slug) → Promise<product | null>`
  - `getFeaturedProducts(limit = 8) → Promise<product[]>`
  - `getFilterFacets() → Promise<{ categories, sizes, colors }>`
  - `getCategories() → Promise<{ slug, name, description }[]>`
  - Product shape returned to pages: `{ id: String(_id), name, slug, description, price, compareAtPrice?, category: <slug>, variants, sizes, colors, images, isActive, createdAt }`. `category` is the Category **slug** (resolved via `.populate("category", "slug")`), matching the pre-DB shape the filter UI compares against.

- [ ] **Step 1: Rewrite `lib/catalog/categories.js`**

```js
// lib/catalog/categories.js
import { connectToDatabase } from "../db.js";
import Category from "../../models/Category.js";

export async function getCategories() {
  await connectToDatabase();
  const docs = await Category.find({}).sort({ slug: 1 }).lean();
  return docs.map((c) => ({ slug: c.slug, name: c.name, description: c.description }));
}
```

- [ ] **Step 2: Write the failing contract tests for `getCategories`**

Create `lib/catalog/categories.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Category.js", () => ({ default: { find: vi.fn() } }));

import { getCategories } from "./categories.js";
import Category from "../../models/Category.js";

describe("getCategories", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns all categories sorted by slug", async () => {
    Category.find.mockReturnValue({
      sort: () => ({
        lean: async () => [
          { slug: "jeans", name: "Jeans", description: "Denim." },
          { slug: "shirts", name: "Shirts", description: "Shirts." },
        ],
      }),
    });
    const cats = await getCategories();
    expect(Category.find).toHaveBeenCalledWith({});
    expect(cats).toEqual([
      { slug: "jeans", name: "Jeans", description: "Denim." },
      { slug: "shirts", name: "Shirts", description: "Shirts." },
    ]);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx vitest run lib/catalog/categories.test.js`
Expected: FAIL — `TypeError: getCategories is not a function` (the old module exports sync; the new test imports an async function the module doesn't export yet).

- [ ] **Step 4: Rewrite `lib/catalog/products.js`**

```js
// lib/catalog/products.js
// Mongo-backed data-access layer. Pages call this stable API; the switch from
// mock to DB happened in Phase 4. Filter/sort/paginate stay in the pure
// query.js helpers over the fetched active set (the catalog is small).
import { connectToDatabase } from "../db.js";
import Product from "../../models/Product.js";
import { getCategories } from "./categories.js";
import { filterProducts, sortProducts, paginate } from "./query.js";
import { PAGE_SIZE } from "./constants.js";

async function getActiveProducts() {
  await connectToDatabase();
  const docs = await Product.find({ isActive: true }).populate("category", "slug").lean();
  return docs.map((p) => ({
    id: String(p._id),
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    ...(p.compareAtPrice ? { compareAtPrice: p.compareAtPrice } : {}),
    // category is a populated Category ref; expose its slug to match the
    // pre-DB product shape (filters compare against slug strings).
    category: p.category?.slug ?? null,
    variants: p.variants,
    sizes: p.sizes,
    colors: p.colors,
    images: p.images,
    isActive: p.isActive,
    createdAt: p.createdAt.toISOString(),
  }));
}

export async function getProducts({ category, size, color, minPrice, maxPrice, sort, page = 1 } = {}) {
  const active = await getActiveProducts();
  const filtered = filterProducts(active, { category, size, color, minPrice, maxPrice });
  const sorted = sortProducts(filtered, sort);
  return paginate(sorted, page, PAGE_SIZE);
}

export async function getProductBySlug(slug) {
  const active = await getActiveProducts();
  return active.find((p) => p.slug === slug) ?? null;
}

export async function getFeaturedProducts(limit = 8) {
  const active = await getActiveProducts();
  return sortProducts(active, "newest").slice(0, limit);
}

export async function getFilterFacets() {
  const active = await getActiveProducts();
  const categorySlugs = new Set(active.map((p) => p.category));
  const categories = (await getCategories())
    .filter((c) => categorySlugs.has(c.slug))
    .map((c) => ({ slug: c.slug, name: c.name }));
  const sizes = [...new Set(active.flatMap((p) => p.sizes))];
  const colors = [...new Set(active.flatMap((p) => p.colors))];
  return { categories, sizes, colors };
}
```

- [ ] **Step 5: Rewrite `lib/catalog/products.test.js` as contract tests**

Replace the entire file:

```js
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
  createdAt: new Date(`2026-01-0${n}T00:00:00.000Z`),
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
});

describe("getProducts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries only active products and maps docs to the page shape", async () => {
    mockFind([doc(1), doc(2)]);
    const r = await getProducts({ page: 1 });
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
```

- [ ] **Step 6: Run the rewritten tests to verify they fail**

Run: `npx vitest run lib/catalog/products.test.js lib/catalog/categories.test.js`
Expected: FAIL — old `products.js`/`categories.js` are sync and return mock arrays synchronously, so `await` yields a non-promise and `Product.find` is never called. (`TypeError`/assertion failures.)

- [ ] **Step 7: Update the pages that call the data layer**

`app/page.js` — make the component async and await the two calls in parallel:

```js
import Link from "next/link";
import { getFeaturedProducts } from "@/lib/catalog/products.js";
import { getCategories } from "@/lib/catalog/categories.js";
import ProductGrid from "@/components/ProductGrid.js";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site.js";

export default async function Home() {
  const [featured, categories] = await Promise.all([getFeaturedProducts(8), getCategories()]);
  // ... rest of the existing JSX is unchanged
}
```

`app/products/page.js` — await the facet + product calls:

```js
export default async function ProductsPage({ searchParams }) {
  const current = parseCatalogSearchParams(await searchParams);
  const [facets, products] = await Promise.all([getFilterFacets(), getProducts(current)]);
  const { items, total, page, totalPages } = products;
  // ... rest of the existing JSX is unchanged
}
```

`app/products/[slug]/page.js` — await in both `generateMetadata` and the page:

```js
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return { title: product ? product.name : "Product not found" };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const category = (await getCategories()).find((c) => c.slug === product.category);
  // ... rest of the existing JSX is unchanged
}
```

Leave the JSX bodies of all three pages exactly as they are — only the data lines above change.

- [ ] **Step 8: Run the full unit suite**

Run: `npm test`
Expected: PASS — including the rewritten contract tests and all existing suite. (The storefront now resolves through mocked models; the e2e suite verifies against real seeded Mongo in Task 7.)

- [ ] **Step 9: Commit**

```bash
git add lib/catalog/products.js lib/catalog/categories.js lib/catalog/products.test.js lib/catalog/categories.test.js app/page.js app/products/page.js "app/products/[slug]/page.js"
git commit -m "feat: switch catalog data layer to MongoDB"
```

---

### Task 3: Add Cart State, Storage, and Reducer Helpers

**Files:**
- Create: `lib/cart/cart.js`
- Create: `lib/cart/storage.js`
- Test: `lib/cart/cart.test.js`
- Create: `lib/cart/storage.test.js`

**Interfaces:**
- Produces (consumed by Task 4's provider, cart page, and checkout):
  - `cartKey(productId, size, color) → string` — `${productId}:${size}:${color}`
  - `addItem(cart, item) → cart'` — merges by key, qty += , capped at the item's `stock` snapshot; immutable
  - `updateQty(cart, key, qty) → cart'` — clamps to `[1, stock]`; ignores non-integer or `< 1`
  - `removeItem(cart, key) → cart'`
  - `cartSubtotal(cart) → number`
  - `cartCount(cart) → number`
  - `loadCart() → item[]` (SSR-safe: `[]` without `window`, or on corrupt/JSON-unparseable storage)
  - `saveCart(cart) → void` (SSR no-op; never throws)
  - Cart item shape: `{ productId, slug, name, price, image, size, color, qty, stock }`

- [ ] **Step 1: Write the failing tests for `lib/cart/cart.js`**

Create `lib/cart/cart.test.js`:

```js
import { describe, it, expect } from "vitest";
import { cartKey, addItem, updateQty, removeItem, cartSubtotal, cartCount } from "./cart.js";

const item = (overrides = {}) => ({
  productId: "64f000000000000000000001",
  slug: "classic-cotton-tee",
  name: "Classic Cotton Tee",
  price: 799,
  image: "/placeholders/p1.svg",
  size: "M",
  color: "black",
  qty: 1,
  stock: 5,
  ...overrides,
});

describe("cartKey", () => {
  it("combines productId, size, and color", () => {
    expect(cartKey("p1", "M", "black")).toBe("p1:M:black");
  });
});

describe("addItem", () => {
  it("appends a new line", () => {
    const cart = addItem([], item());
    expect(cart).toHaveLength(1);
    expect(cart[0].qty).toBe(1);
  });

  it("merges an existing line by key and increments qty", () => {
    const cart = addItem(addItem([], item()), item());
    expect(cart).toHaveLength(1);
    expect(cart[0].qty).toBe(2);
  });

  it("keeps different size/color as separate lines", () => {
    const cart = addItem(addItem([], item()), item({ size: "L", color: "white" }));
    expect(cart).toHaveLength(2);
  });

  it("caps qty at the stock snapshot", () => {
    const cart = addItem(addItem([], item()), item({ qty: 9 }));
    expect(cart[0].qty).toBe(5);
  });

  it("does not cap when stock is unknown", () => {
    const cart = addItem([], item({ stock: undefined, qty: 3 }));
    expect(cart[0].qty).toBe(3);
  });

  it("does not mutate the input cart", () => {
    const original = [item()];
    const next = addItem(original, item({ size: "L" }));
    expect(original).toHaveLength(1);
    expect(original[0].qty).toBe(1);
    expect(next).toHaveLength(2);
  });
});

describe("updateQty", () => {
  it("updates qty for the matching key", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 3);
    expect(cart[0].qty).toBe(3);
  });

  it("clamps qty to the stock snapshot", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 99);
    expect(cart[0].qty).toBe(5);
  });

  it("ignores qty below 1", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 0);
    expect(cart[0].qty).toBe(1);
  });

  it("ignores non-integer qty", () => {
    const cart = updateQty([item()], "64f000000000000000000001:M:black", 2.5);
    expect(cart[0].qty).toBe(1);
  });

  it("leaves other lines untouched", () => {
    const cart = updateQty(
      [item(), item({ size: "L", color: "white" })],
      "64f000000000000000000001:M:black",
      4
    );
    expect(cart[0].qty).toBe(4);
    expect(cart[1].qty).toBe(1);
  });
});

describe("removeItem", () => {
  it("removes the matching line", () => {
    const cart = removeItem([item(), item({ size: "L" })], "64f000000000000000000001:M:black");
    expect(cart).toHaveLength(1);
    expect(cart[0].size).toBe("L");
  });
});

describe("cartSubtotal", () => {
  it("sums price * qty across lines", () => {
    expect(cartSubtotal([item(), item({ price: 999, qty: 2 })])).toBe(799 + 1998);
  });
});

describe("cartCount", () => {
  it("sums qty across lines", () => {
    expect(cartCount([item(), item({ qty: 3 })])).toBe(4);
  });
});
```

- [ ] **Step 2: Write the failing tests for `lib/cart/storage.js`**

Create `lib/cart/storage.test.js`:

```js
import { describe, it, expect, vi, afterEach } from "vitest";
import { loadCart, saveCart } from "./storage.js";

describe("cart storage", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("round-trips a cart through localStorage", () => {
    const cart = [{ productId: "p1", size: "M", color: "black", qty: 2 }];
    saveCart(cart);
    expect(loadCart()).toEqual(cart);
  });

  it("returns an empty array when nothing is stored", () => {
    expect(loadCart()).toEqual([]);
  });

  it("returns an empty array when stored JSON is corrupt", () => {
    localStorage.setItem("bfd-cart", "not-json{{");
    expect(loadCart()).toEqual([]);
  });

  it("returns an empty array when the stored value is not an array", () => {
    localStorage.setItem("bfd-cart", JSON.stringify({ nope: true }));
    expect(loadCart()).toEqual([]);
  });

  it("returns an empty array when window is unavailable (SSR)", () => {
    vi.stubGlobal("window", undefined);
    expect(loadCart()).toEqual([]);
  });

  it("does not throw when localStorage writes fail", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(() => saveCart([{ qty: 1 }])).not.toThrow();
  });

  it("does not write when window is unavailable (SSR)", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    vi.stubGlobal("window", undefined);
    saveCart([{ qty: 1 }]);
    expect(setItem).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npx vitest run lib/cart`
Expected: FAIL — `Failed to resolve import "./cart.js"` / `"./storage.js"` (modules don't exist yet).

- [ ] **Step 4: Implement `lib/cart/cart.js`**

```js
// lib/cart/cart.js
// Pure, immutable cart operations. The reducer in components/CartProvider.js
// dispatches into these; the order API (lib/orders/) re-validates prices and
// stock server-side, so this is display/session state only.

export function cartKey(productId, size, color) {
  return `${productId}:${size}:${color}`;
}

// A positive integer ceiling for a line quantity: the variant's stock snapshot
// taken at add time. Falls back to `qty` when stock is unknown.
function capQty(qty, stock) {
  return typeof stock === "number" && Number.isFinite(stock) ? Math.min(qty, stock) : qty;
}

export function addItem(cart, item) {
  const key = cartKey(item.productId, item.size, item.color);
  const existing = cart.find((entry) => cartKey(entry.productId, entry.size, entry.color) === key);
  if (!existing) {
    return [...cart, { ...item, qty: capQty(item.qty, item.stock) }];
  }
  return cart.map((entry) =>
    cartKey(entry.productId, entry.size, entry.color) === key
      ? { ...entry, qty: capQty(entry.qty + item.qty, entry.stock) }
      : entry
  );
}

export function updateQty(cart, key, qty) {
  if (!Number.isInteger(qty) || qty < 1) return cart;
  return cart.map((entry) =>
    cartKey(entry.productId, entry.size, entry.color) === key
      ? { ...entry, qty: capQty(qty, entry.stock) }
      : entry
  );
}

export function removeItem(cart, key) {
  return cart.filter((entry) => cartKey(entry.productId, entry.size, entry.color) !== key);
}

export function cartSubtotal(cart) {
  return cart.reduce((sum, entry) => sum + entry.price * entry.qty, 0);
}

export function cartCount(cart) {
  return cart.reduce((sum, entry) => sum + entry.qty, 0);
}
```

- [ ] **Step 5: Implement `lib/cart/storage.js`**

```js
// lib/cart/storage.js
const STORAGE_KEY = "bfd-cart";

export function loadCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Corrupt JSON, private-mode storage, or a blocked read: fall back to empty.
    return [];
  }
}

export function saveCart(cart) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Storage full or blocked; the cart simply won't persist this write.
  }
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run lib/cart`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/cart
git commit -m "feat: add cart state, storage, and reducer helpers"
```

---

### Task 4: Wire Add-to-Cart, Cart Badge, and Cart Page

**Files:**
- Create: `components/CartProvider.js`
- Create: `components/CartLink.js`
- Create: `app/cart/page.js`
- Create: `app/cart/page.test.js`
- Create: `components/CartLink.test.js`
- Create: `app/products/[slug]/_components/AddToCartButton.test.js`
- Modify: `components/Header.js`
- Modify: `components/Header.test.js`
- Modify: `app/layout.js`
- Modify: `app/products/[slug]/_components/AddToCartButton.js`
- Modify: `app/products/[slug]/_components/VariantSelector.js`
- Modify: `app/products/[slug]/_components/VariantSelector.test.js`

**Interfaces:**
- Consumes: `lib/cart/*` from Task 3.
- Produces:
  - `CartProvider` (client) — context + `useCart()` hook exposing `{ cart, count, subtotal, addItem(item), updateQty(key, qty), removeItem(key), clearCart() }`.
  - `CartLink` (client) — header link to `/cart` showing `Cart (N)` when `count > 0`, else `Cart`.
  - `AddToCartButton({ product, size, color, disabled })` (client) — adds via `useCart().addItem`.
  - `/cart` page (client) — line items, qty `+`/`−`, remove, subtotal, checkout link, empty state.

- [ ] **Step 1: Write the failing tests for the cart UI pieces**

Create `components/CartLink.test.js`:

```js
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import CartLink from "./CartLink.js";
import { CartProvider } from "./CartProvider.js";

describe("CartLink", () => {
  beforeEach(() => localStorage.clear());

  it("links to /cart with no count when the cart is empty", async () => {
    render(
      <CartProvider>
        <CartLink />
      </CartProvider>
    );
    await waitFor(() => {
      expect(screen.getByRole("link", { name: /^cart$/i })).toHaveAttribute("href", "/cart");
    });
  });

  it("shows the item count from storage", async () => {
    localStorage.setItem(
      "bfd-cart",
      JSON.stringify([
        { productId: "p1", slug: "a", name: "A", price: 100, image: "/p1.svg", size: "M", color: "black", qty: 2, stock: 5 },
      ])
    );
    render(
      <CartProvider>
        <CartLink />
      </CartProvider>
    );
    await waitFor(() => {
      expect(screen.getByRole("link", { name: /cart \(2\)/i })).toHaveAttribute("href", "/cart");
    });
  });
});
```

Create `app/products/[slug]/_components/AddToCartButton.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AddToCartButton from "./AddToCartButton.js";

const { addItemMock } = vi.hoisted(() => ({ addItemMock: vi.fn() }));
vi.mock("@/components/CartProvider.js", () => ({ useCart: () => ({ addItem: addItemMock }) }));

const product = {
  id: "64f000000000000000000001",
  slug: "classic-cotton-tee",
  name: "Classic Cotton Tee",
  price: 799,
  images: ["/placeholders/p1.svg"],
  variants: [{ size: "M", color: "black", stock: 5 }],
};

describe("AddToCartButton", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is disabled until a size and color are selected", () => {
    render(<AddToCartButton product={product} size={null} color={null} />);
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
  });

  it("respects an explicit disabled prop", () => {
    render(<AddToCartButton product={product} size="M" color="black" disabled />);
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
  });

  it("adds the selected variant to the cart", async () => {
    const user = userEvent.setup();
    render(<AddToCartButton product={product} size="M" color="black" />);
    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(addItemMock).toHaveBeenCalledWith({
      productId: "64f000000000000000000001",
      slug: "classic-cotton-tee",
      name: "Classic Cotton Tee",
      price: 799,
      image: "/placeholders/p1.svg",
      size: "M",
      color: "black",
      qty: 1,
      stock: 5,
    });
  });

  it("shows an added confirmation after clicking", async () => {
    const user = userEvent.setup();
    render(<AddToCartButton product={product} size="M" color="black" />);
    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(await screen.findByRole("button", { name: /added/i })).toBeInTheDocument();
  });
});
```

Create `app/cart/page.test.js`:

```js
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CartPage from "./page.js";
import { CartProvider } from "@/components/CartProvider.js";

const items = [
  { productId: "64f000000000000000000001", slug: "classic-cotton-tee", name: "Classic Cotton Tee", price: 799, image: "/placeholders/p1.svg", size: "M", color: "black", qty: 2, stock: 5 },
  { productId: "64f000000000000000000002", slug: "slim-fit-jeans", name: "Slim Fit Jeans", price: 2499, image: "/placeholders/p2.svg", size: "30", color: "blue", qty: 1, stock: 10 },
];

describe("CartPage", () => {
  beforeEach(() => localStorage.clear());

  it("renders an empty state when the cart is empty", async () => {
    render(
      <CartProvider>
        <CartPage />
      </CartProvider>
    );
    expect(await screen.findByText(/your cart is empty/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /shop now/i })).toHaveAttribute("href", "/products");
  });

  it("lists cart items with quantities and subtotal", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    render(
      <CartProvider>
        <CartPage />
      </CartProvider>
    );
    expect(await screen.findByText("Classic Cotton Tee")).toBeInTheDocument();
    expect(screen.getByText("Slim Fit Jeans")).toBeInTheDocument();
    expect(screen.getByText("M / black")).toBeInTheDocument();
    expect(screen.getByText("₹4,097")).toBeInTheDocument(); // 799*2 + 2499
  });

  it("increases and decreases a quantity", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartPage />
      </CartProvider>
    );
    await screen.findByText("Classic Cotton Tee");
    const firstRow = screen.getByText("Classic Cotton Tee").closest("li");
    await user.click(within(firstRow).getByRole("button", { name: /increase quantity/i }));
    expect(within(firstRow).getByText("3")).toBeInTheDocument();
    await user.click(within(firstRow).getByRole("button", { name: /decrease quantity/i }));
    expect(within(firstRow).getByText("2")).toBeInTheDocument();
  });

  it("removes an item", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartPage />
      </CartProvider>
    );
    await screen.findByText("Classic Cotton Tee");
    const firstRow = screen.getByText("Classic Cotton Tee").closest("li");
    await user.click(within(firstRow).getByRole("button", { name: /remove item/i }));
    await waitFor(() => expect(screen.queryByText("Classic Cotton Tee")).not.toBeInTheDocument());
    expect(screen.getByText("Slim Fit Jeans")).toBeInTheDocument();
  });

  it("links to checkout", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    render(
      <CartProvider>
        <CartPage />
      </CartProvider>
    );
    await screen.findByText("Classic Cotton Tee");
    expect(screen.getByRole("link", { name: /proceed to checkout/i })).toHaveAttribute("href", "/checkout");
  });
});
```

- [ ] **Step 2: Update the existing `VariantSelector.test.js` and `Header.test.js`**

`app/products/[slug]/_components/VariantSelector.test.js` — add a `useCart` mock at the top and replace the first test:

```js
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import VariantSelector from "./VariantSelector.js";

const { addItemMock } = vi.hoisted(() => ({ addItemMock: vi.fn() }));
vi.mock("@/components/CartProvider.js", () => ({ useCart: () => ({ addItem: addItemMock }) }));
```

Then replace the first test (`"keeps Add to Cart disabled (cart is a later phase)"`) with:

```js
it("keeps Add to Cart disabled until a variant is selected", () => {
  render(<VariantSelector product={product} />);
  expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
});

it("enables Add to Cart once an in-stock variant is selected", async () => {
  const user = userEvent.setup();
  render(<VariantSelector product={product} />);
  await user.click(screen.getByRole("button", { name: "M" }));
  await user.click(screen.getByRole("button", { name: "black" }));
  expect(screen.getByRole("button", { name: /add to cart/i })).toBeEnabled();
});
```

Leave the other two VariantSelector tests unchanged.

`components/Header.test.js` — add a `CartLink` mock after the imports so the header doesn't hit the real context:

```js
vi.mock("./CartLink.js", () => ({ default: () => null }));
```

- [ ] **Step 3: Run the new/changed tests to verify they fail**

Run: `npx vitest run components/CartLink.test.js "app/cart/page.test.js" "app/products/[slug]/_components/AddToCartButton.test.js" "app/products/[slug]/_components/VariantSelector.test.js" components/Header.test.js`
Expected: FAIL — `Failed to resolve import` for `./CartProvider.js`, `./CartLink.js`, `./page.js`, and `VariantSelector` renders a button that throws because `useCart` has no provider.

- [ ] **Step 4: Implement `components/CartProvider.js`**

```js
"use client";

// Client cart provider: useReducer over the pure lib/cart helpers, hydrated
// from and persisted to localStorage. Initial state is empty on both server
// and first client render (avoids a hydration mismatch); the stored cart is
// loaded once on mount, so the header badge may flash 0 briefly — accepted.
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import { addItem, updateQty, removeItem, cartSubtotal, cartCount } from "@/lib/cart/cart.js";
import { loadCart, saveCart } from "@/lib/cart/storage.js";

const CartContext = createContext(null);

function reducer(cart, action) {
  switch (action.type) {
    case "hydrate":
      return action.cart;
    case "add":
      return addItem(cart, action.item);
    case "updateQty":
      return updateQty(cart, action.key, action.qty);
    case "remove":
      return removeItem(cart, action.key);
    case "clear":
      return [];
    default:
      return cart;
  }
}

export function CartProvider({ children }) {
  const [cart, dispatch] = useReducer(reducer, []);

  useEffect(() => {
    dispatch({ type: "hydrate", cart: loadCart() });
  }, []);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  const value = useMemo(
    () => ({
      cart,
      count: cartCount(cart),
      subtotal: cartSubtotal(cart),
      addItem: (item) => dispatch({ type: "add", item }),
      updateQty: (key, qty) => dispatch({ type: "updateQty", key, qty }),
      removeItem: (key) => dispatch({ type: "remove", key }),
      clearCart: () => dispatch({ type: "clear" }),
    }),
    [cart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
```

- [ ] **Step 5: Implement `components/CartLink.js`**

```js
"use client";

import Link from "next/link";
import { useCart } from "./CartProvider.js";

export default function CartLink() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="text-sm font-medium hover:underline">
      Cart{count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
```

- [ ] **Step 6: Implement `app/cart/page.js`**

```js
"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/CartProvider.js";
import { cartKey } from "@/lib/cart/cart.js";
import { formatINR } from "@/lib/format.js";

export default function CartPage() {
  const { cart, updateQty, removeItem, subtotal } = useCart();

  if (cart.length === 0) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Your cart</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Your cart is empty.</p>
        <Link href="/products" className="underline">
          Shop now
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Your cart</h1>
      <ul className="mt-6 divide-y divide-black/10 dark:divide-white/15">
        {cart.map((item) => {
          const key = cartKey(item.productId, item.size, item.color);
          return (
            <li key={key} className="flex items-center gap-4 py-4">
              <Link
                href={`/products/${item.slug}`}
                className="relative h-16 w-16 overflow-hidden rounded bg-zinc-100 dark:bg-zinc-900"
              >
                <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
              </Link>
              <div className="flex-1">
                <p className="text-sm font-medium">{item.name}</p>
                <p className="text-xs text-zinc-500">{item.size} / {item.color}</p>
                <p className="text-sm">{formatINR(item.price)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateQty(key, item.qty - 1)}
                  aria-label="Decrease quantity"
                  className="rounded border border-black/20 px-2 py-1 dark:border-white/25"
                >
                  -
                </button>
                <span className="w-6 text-center text-sm">{item.qty}</span>
                <button
                  type="button"
                  onClick={() => updateQty(key, item.qty + 1)}
                  aria-label="Increase quantity"
                  className="rounded border border-black/20 px-2 py-1 dark:border-white/25"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(key)}
                  className="ml-2 text-sm text-red-600 underline"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex items-center justify-between border-t border-black/10 pt-4 dark:border-white/15">
        <span className="font-medium">Subtotal</span>
        <span className="font-semibold">{formatINR(subtotal)}</span>
      </div>
      <Link
        href="/checkout"
        className="mt-4 block rounded-full bg-black px-6 py-3 text-center text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        Proceed to checkout
      </Link>
    </div>
  );
}
```

- [ ] **Step 7: Update `components/Header.js`**

Add the import and render `CartLink` between Shop and Account/Login:

```js
import Link from "next/link";
import { SITE_NAME } from "../lib/site.js";
import CartLink from "./CartLink.js";
```

```js
        <div className="flex items-center gap-4">
          <Link href="/products" className="text-sm font-medium hover:underline">
            Shop
          </Link>
          <CartLink />
          {user ? (
```

- [ ] **Step 8: Update `app/layout.js`**

Import `CartProvider` and wrap the body content so the header badge and all routes can read the cart:

```js
import CartProvider from "@/components/CartProvider.js";
```

```js
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <Header session={session} />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
```

- [ ] **Step 9: Update `AddToCartButton.js` and `VariantSelector.js`**

Replace `app/products/[slug]/_components/AddToCartButton.js` entirely:

```js
"use client";

import { useState } from "react";
import { useCart } from "@/components/CartProvider.js";

export default function AddToCartButton({ product, size, color, disabled = false }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const isDisabled = disabled || !size || !color;

  function handleAdd() {
    const variant = product.variants.find((v) => v.size === size && v.color === color);
    if (!variant || variant.stock <= 0) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images[0],
      size,
      color,
      qty: 1,
      stock: variant.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={isDisabled}
      className="mt-6 w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black"
    >
      {added ? "Added" : "Add to cart"}
    </button>
  );
}
```

In `app/products/[slug]/_components/VariantSelector.js`, replace the last line's `<AddToCartButton disabled />` with:

```js
      <AddToCartButton
        product={product}
        size={size}
        color={color}
        disabled={!selected || selected.stock <= 0}
      />
```

- [ ] **Step 10: Run the unit suite**

Run: `npm test`
Expected: PASS — new cart UI tests plus the updated `VariantSelector`/`Header` tests. (Coverage gate on `lib/**`+`models/**` must stay ≥80%.)

- [ ] **Step 11: Commit**

```bash
git add components/CartProvider.js components/CartLink.js components/CartLink.test.js components/Header.js components/Header.test.js app/layout.js app/cart app/products/[slug]/_components/AddToCartButton.js app/products/[slug]/_components/AddToCartButton.test.js app/products/[slug]/_components/VariantSelector.js app/products/[slug]/_components/VariantSelector.test.js
git commit -m "feat: wire add-to-cart, cart badge, and cart page"
```

---

### Task 5: Add Order Validation, Pricing, and Create-Order Service

**Files:**
- Create: `lib/orders/constants.js`
- Create: `lib/orders/validation.js`
- Create: `lib/orders/pricing.js`
- Create: `lib/orders/create-order.js`
- Test: `lib/orders/validation.test.js`
- Create: `lib/orders/pricing.test.js`
- Create: `lib/orders/create-order.test.js`

**Interfaces:**
- Consumes: `connectToDatabase` from `@/lib/db.js`; `Order`/`Product` models.
- Produces (consumed by Task 6's API + checkout form):
  - `FLAT_SHIPPING_FEE = 99`, `FREE_SHIPPING_THRESHOLD = 1999`
  - `validateShippingAddress(address) → { ok: boolean, errors: { field: message } }`
  - `validateOrderItems(items) → { ok: boolean, errors: string[] }`
  - `computeOrderTotals(items, { flatShippingFee, freeShippingThreshold }?) → { subtotal, shippingFee, total }` where `items` are `{ price, qty }`
  - `createOrder({ userId, items, shippingAddress }) → { ok, status, message?, errors?, order?: { id, total } }`

- [ ] **Step 1: Write the failing tests**

Create `lib/orders/validation.test.js`:

```js
import { describe, it, expect } from "vitest";
import { validateShippingAddress, validateOrderItems } from "./validation.js";

const validAddress = {
  name: "Asha",
  line1: "12 MG Road",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560001",
  phone: "9876543210",
};

describe("validateShippingAddress", () => {
  it("accepts a complete address", () => {
    const r = validateShippingAddress(validAddress);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual({});
  });

  it("rejects missing required fields", () => {
    const r = validateShippingAddress({ name: "Asha" });
    expect(r.ok).toBe(false);
    expect(r.errors).toHaveProperty("line1");
    expect(r.errors).toHaveProperty("city");
    expect(r.errors).toHaveProperty("pincode");
  });

  it("rejects blank strings", () => {
    const r = validateShippingAddress({ ...validAddress, pincode: "   " });
    expect(r.ok).toBe(false);
    expect(r.errors.pincode).toMatch(/required/i);
  });

  it("does not require the optional line2 field", () => {
    const r = validateShippingAddress({ ...validAddress, line2: "" });
    expect(r.ok).toBe(true);
  });

  it("rejects a missing payload", () => {
    const r = validateShippingAddress();
    expect(r.ok).toBe(false);
    expect(Object.keys(r.errors).length).toBeGreaterThan(0);
  });
});

describe("validateOrderItems", () => {
  const item = (o = {}) => ({ productId: "64f000000000000000000001", size: "M", color: "black", qty: 1, ...o });

  it("accepts valid items", () => {
    const r = validateOrderItems([item()]);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
  });

  it("rejects an empty cart and non-array payloads", () => {
    expect(validateOrderItems([]).ok).toBe(false);
    expect(validateOrderItems().ok).toBe(false);
    expect(validateOrderItems("nope").ok).toBe(false);
  });

  it("rejects a non-ObjectId productId", () => {
    const r = validateOrderItems([item({ productId: "not-an-id" })]);
    expect(r.ok).toBe(false);
    expect(r.errors[0]).toMatch(/productId is invalid/i);
  });

  it("rejects a missing size or color", () => {
    const r = validateOrderItems([item({ size: "" }), item({ color: "  " })]);
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => /size is required/i.test(e))).toBe(true);
    expect(r.errors.some((e) => /color is required/i.test(e))).toBe(true);
  });

  it("rejects a non-positive qty", () => {
    const r = validateOrderItems([item({ qty: 0 }), item({ qty: 2.5 })]);
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => /qty must be a positive integer/i.test(e))).toBe(true);
  });
});
```

Create `lib/orders/pricing.test.js`:

```js
import { describe, it, expect } from "vitest";
import { computeOrderTotals } from "./pricing.js";

describe("computeOrderTotals", () => {
  it("sums subtotal from price * qty", () => {
    const { subtotal } = computeOrderTotals([{ price: 799, qty: 1 }, { price: 2499, qty: 2 }]);
    expect(subtotal).toBe(799 + 4998);
  });

  it("adds the flat shipping fee below the threshold", () => {
    expect(computeOrderTotals([{ price: 500, qty: 1 }])).toEqual({
      subtotal: 500,
      shippingFee: 99,
      total: 599,
    });
  });

  it("waives shipping at the threshold", () => {
    const r = computeOrderTotals([{ price: 1999, qty: 1 }]);
    expect(r.shippingFee).toBe(0);
    expect(r.total).toBe(1999);
  });

  it("waives shipping above the threshold", () => {
    const r = computeOrderTotals([{ price: 1000, qty: 2 }]);
    expect(r.shippingFee).toBe(0);
    expect(r.total).toBe(2000);
  });

  it("accepts custom fee/threshold overrides", () => {
    expect(computeOrderTotals([{ price: 1000, qty: 1 }], { flatShippingFee: 50, freeShippingThreshold: 500 })).toEqual({
      subtotal: 1000,
      shippingFee: 0,
      total: 1000,
    });
  });
});
```

Create `lib/orders/create-order.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Order.js", () => ({ default: { create: vi.fn() } }));
vi.mock("../../models/Product.js", () => ({ default: { find: vi.fn() } }));

import { createOrder } from "./create-order.js";
import { connectToDatabase } from "../db.js";
import Order from "../../models/Order.js";
import Product from "../../models/Product.js";

const product = (overrides = {}) => ({
  _id: "64f000000000000000000001",
  name: "Classic Cotton Tee",
  price: 799,
  variants: [
    { size: "M", color: "black", stock: 5 },
    { size: "L", color: "black", stock: 0 },
  ],
  isActive: true,
  ...overrides,
});

const validAddress = {
  name: "Asha",
  line1: "12 MG Road",
  line2: "Floor 2",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560001",
  phone: "9876543210",
};

const validItem = (overrides = {}) => ({
  productId: "64f000000000000000000001",
  size: "M",
  color: "black",
  qty: 2,
  ...overrides,
});

describe("createOrder", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects invalid items without touching the DB", async () => {
    const result = await createOrder({ userId: "u1", items: [], shippingAddress: validAddress });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  it("rejects an invalid shipping address", async () => {
    const result = await createOrder({ userId: "u1", items: [validItem()], shippingAddress: {} });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(result.errors).toHaveProperty("city");
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  it("returns 400 when a product is missing or inactive", async () => {
    Product.find.mockReturnValue({ lean: async () => [] });
    const result = await createOrder({ userId: "u1", items: [validItem()], shippingAddress: validAddress });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(result.message).toMatch(/no longer available/i);
    expect(Order.create).not.toHaveBeenCalled();
  });

  it("returns 400 when the variant is out of stock", async () => {
    Product.find.mockReturnValue({
      lean: async () => [product({ variants: [{ size: "M", color: "black", stock: 0 }] })],
    });
    const result = await createOrder({ userId: "u1", items: [validItem()], shippingAddress: validAddress });
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/out of stock/i);
    expect(Order.create).not.toHaveBeenCalled();
  });

  it("returns 400 when stock is insufficient for the quantity", async () => {
    Product.find.mockReturnValue({
      lean: async () => [product({ variants: [{ size: "M", color: "black", stock: 1 }] })],
    });
    const result = await createOrder({ userId: "u1", items: [validItem({ qty: 3 })], shippingAddress: validAddress });
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/only 1 left/i);
  });

  it("creates a pending order priced from the DB", async () => {
    Product.find.mockReturnValue({ lean: async () => [product()] });
    Order.create.mockImplementation(async (doc) => ({ _id: "order-1", ...doc }));
    const result = await createOrder({ userId: "u1", items: [validItem({ qty: 2 })], shippingAddress: validAddress });
    expect(result.ok).toBe(true);
    expect(result.status).toBe(201);
    expect(Order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        user: "u1",
        subtotal: 1598, // 799 * 2
        shippingFee: 99,
        total: 1697,
        paymentStatus: "pending",
        orderStatus: "placed",
        items: [{ product: "64f000000000000000000001", qty: 2, size: "M", color: "black", price: 799 }],
        shippingAddress: validAddress,
      })
    );
    expect(result.order).toEqual({ id: "order-1", total: 1697 });
  });

  it("applies free shipping above the threshold", async () => {
    Product.find.mockReturnValue({ lean: async () => [product({ price: 1000 })] });
    Order.create.mockImplementation(async (doc) => ({ _id: "order-2", ...doc }));
    const result = await createOrder({ userId: "u1", items: [validItem({ qty: 2 })], shippingAddress: validAddress });
    expect(result.ok).toBe(true);
    expect(Order.create).toHaveBeenCalledWith(
      expect.objectContaining({ subtotal: 2000, shippingFee: 0, total: 2000 })
    );
  });

  it("resolves multiple items and uses each product's price", async () => {
    Product.find.mockReturnValue({
      lean: async () => [
        product({ _id: "64f000000000000000000001", price: 799 }),
        product({
          _id: "64f000000000000000000002",
          name: "Slim Fit Jeans",
          price: 2499,
          variants: [{ size: "30", color: "blue", stock: 10 }],
        }),
      ],
    });
    Order.create.mockImplementation(async (doc) => ({ _id: "order-3", ...doc }));
    const result = await createOrder({
      userId: "u1",
      items: [
        validItem({ qty: 1 }),
        { productId: "64f000000000000000000002", size: "30", color: "blue", qty: 1 },
      ],
      shippingAddress: validAddress,
    });
    expect(result.ok).toBe(true);
    expect(Order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        subtotal: 3298, // 799 + 2499
        shippingFee: 0, // >= threshold
        total: 3298,
      })
    );
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run lib/orders`
Expected: FAIL — `Failed to resolve import` for the four new modules.

- [ ] **Step 3: Implement `lib/orders/constants.js`**

```js
// lib/orders/constants.js
export const FLAT_SHIPPING_FEE = 99;
export const FREE_SHIPPING_THRESHOLD = 1999; // subtotal in INR
```

- [ ] **Step 4: Implement `lib/orders/validation.js`**

```js
// lib/orders/validation.js
const REQUIRED_ADDRESS_FIELDS = ["name", "line1", "city", "state", "pincode", "phone"];
// Order item product refs must be valid MongoDB ObjectIds (24 hex chars).
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function validateShippingAddress(address = {}) {
  const errors = {};
  for (const field of REQUIRED_ADDRESS_FIELDS) {
    if (typeof address[field] !== "string" || address[field].trim().length === 0) {
      errors[field] = `${field} is required.`;
    }
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

export function validateOrderItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, errors: ["Your cart is empty."] };
  }
  const errors = [];
  items.forEach((item, i) => {
    const field = `items[${i}]`;
    if (!item || typeof item !== "object") {
      errors.push(`${field} must be an object.`);
      return;
    }
    if (typeof item.productId !== "string" || !OBJECT_ID_REGEX.test(item.productId)) {
      errors.push(`${field}.productId is invalid.`);
    }
    if (typeof item.size !== "string" || item.size.trim().length === 0) {
      errors.push(`${field}.size is required.`);
    }
    if (typeof item.color !== "string" || item.color.trim().length === 0) {
      errors.push(`${field}.color is required.`);
    }
    if (!Number.isInteger(item.qty) || item.qty < 1) {
      errors.push(`${field}.qty must be a positive integer.`);
    }
  });
  return { ok: errors.length === 0, errors };
}
```

- [ ] **Step 5: Implement `lib/orders/pricing.js`**

```js
// lib/orders/pricing.js
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD } from "./constants.js";

export function computeOrderTotals(
  items,
  { flatShippingFee = FLAT_SHIPPING_FEE, freeShippingThreshold = FREE_SHIPPING_THRESHOLD } = {}
) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shippingFee = subtotal >= freeShippingThreshold ? 0 : flatShippingFee;
  return { subtotal, shippingFee, total: subtotal + shippingFee };
}
```

- [ ] **Step 6: Implement `lib/orders/create-order.js`**

```js
// lib/orders/create-order.js
// Server-authoritative order creation: resolves products from the DB, validates
// variant availability and stock, prices from DB (never the client), and writes
// an Order with paymentStatus "pending". Payment lands in Phase 5, at which
// point stock is decremented on verified payment — never before.
import { connectToDatabase } from "../db.js";
import Order from "../../models/Order.js";
import Product from "../../models/Product.js";
import { validateOrderItems, validateShippingAddress } from "./validation.js";
import { computeOrderTotals } from "./pricing.js";

export async function createOrder({ userId, items, shippingAddress } = {}) {
  const itemsValidation = validateOrderItems(items);
  if (!itemsValidation.ok) {
    return { ok: false, status: 400, errors: itemsValidation.errors };
  }
  const addressValidation = validateShippingAddress(shippingAddress);
  if (!addressValidation.ok) {
    return { ok: false, status: 400, errors: addressValidation.errors };
  }

  await connectToDatabase();

  const ids = items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean();

  const orderItems = [];
  for (const item of items) {
    const product = products.find((p) => String(p._id) === item.productId);
    if (!product) {
      return { ok: false, status: 400, message: "One or more items are no longer available." };
    }
    const variant = product.variants.find((v) => v.size === item.size && v.color === item.color);
    if (!variant || variant.stock <= 0) {
      return {
        ok: false,
        status: 400,
        message: `${product.name} (${item.size}/${item.color}) is out of stock.`,
      };
    }
    if (variant.stock < item.qty) {
      return {
        ok: false,
        status: 400,
        message: `${product.name} (${item.size}/${item.color}) — only ${variant.stock} left.`,
      };
    }
    orderItems.push({
      product: product._id,
      qty: item.qty,
      size: item.size,
      color: item.color,
      price: product.price,
    });
  }

  const { subtotal, shippingFee, total } = computeOrderTotals(
    orderItems.map(({ price, qty }) => ({ price, qty }))
  );

  const order = await Order.create({
    user: userId,
    items: orderItems,
    shippingAddress,
    subtotal,
    shippingFee,
    total,
    paymentStatus: "pending",
    orderStatus: "placed",
  });

  return { ok: true, status: 201, order: { id: String(order._id), total: order.total } };
}
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npx vitest run lib/orders`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add lib/orders
git commit -m "feat: add order validation, pricing, and create-order service"
```

---

### Task 6: Add Order API and Checkout Flow

**Files:**
- Create: `app/api/orders/route.js`
- Create: `app/checkout/page.js`
- Create: `app/checkout/_components/CheckoutForm.js`
- Create: `app/checkout/_components/CheckoutForm.test.js`
- Create: `app/checkout/success/page.js`
- Modify: `proxy.js`

**Interfaces:**
- Consumes: `createOrder` (Task 5), `auth` from `@/auth.js`, `useCart` (Task 4), `validateShippingAddress` + `computeOrderTotals` (Task 5), `cartKey` (Task 3), `createRateLimiter` from `@/lib/auth/rate-limit.js`.
- Produces:
  - `POST /api/orders` — 201 `{ ok, orderId, total }`; 400 (validation/product-unavailable), 401 (unauthenticated), 429 (rate-limited).
  - `/checkout` page (server, sign-in required) rendering `CheckoutForm`.
  - `/checkout/success?orderId=` page (server, public).
  - `proxy.js` — `/checkout` added to the matcher + redirect rule; `POST /api/orders` rate-limited.

- [ ] **Step 1: Write the failing tests for `CheckoutForm`**

Create `app/checkout/_components/CheckoutForm.test.js`:

```js
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CheckoutForm from "./CheckoutForm.js";
import { useRouter } from "next/navigation";

const { cartMock } = vi.hoisted(() => ({
  cartMock: {
    cart: [
      { productId: "64f000000000000000000001", slug: "classic-cotton-tee", name: "Classic Cotton Tee", price: 799, image: "/placeholders/p1.svg", size: "M", color: "black", qty: 2, stock: 5 },
    ],
    clearCart: vi.fn(),
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/components/CartProvider.js", () => ({ useCart: () => cartMock }));

const ADDRESS = {
  name: "Asha",
  line1: "12 MG Road",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560001",
  phone: "9876543210",
};

async function fillAddress(user) {
  for (const [label, value] of Object.entries({
    "full name": "Asha",
    "address line 1": "12 MG Road",
    city: "Bengaluru",
    state: "Karnataka",
    "pin code": "560001",
    phone: "9876543210",
  })) {
    await user.type(screen.getByLabelText(new RegExp(label, "i")), value);
  }
}

describe("CheckoutForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("renders the order summary from the cart", () => {
    render(<CheckoutForm />);
    expect(screen.getByText("Classic Cotton Tee")).toBeInTheDocument();
    expect(screen.getByText("M / black × 2")).toBeInTheDocument();
    expect(screen.getByText("₹99")).toBeInTheDocument(); // shipping
    expect(screen.getByText("₹1,697")).toBeInTheDocument(); // total (unique)
  });

  it("shows validation errors when the address is incomplete", async () => {
    const user = userEvent.setup();
    render(<CheckoutForm />);
    await user.click(screen.getByRole("button", { name: /place order/i }));
    expect(await screen.findByText(/line1 is required/i)).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("submits the order and routes to the confirmation page", async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockImplementation(() => ({ push, refresh: vi.fn() }));
    global.fetch.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ ok: true, orderId: "order-1", total: 1697 }),
    });

    const user = userEvent.setup();
    render(<CheckoutForm />);
    await fillAddress(user);
    await user.click(screen.getByRole("button", { name: /place order/i }));

    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/orders",
        expect.objectContaining({ method: "POST" })
      )
    );
    const [, init] = global.fetch.mock.calls.find(([url]) => url === "/api/orders");
    const sent = JSON.parse(init.body);
    expect(sent.items).toEqual([
      { productId: "64f000000000000000000001", size: "M", color: "black", qty: 2 },
    ]);
    expect(sent.shippingAddress).toEqual(expect.objectContaining({ name: "Asha", pincode: "560001" }));
    expect(cartMock.clearCart).toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/checkout/success?orderId=order-1"));
  });

  it("shows a server error message when the order fails", async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ message: "Slim Fit Jeans (30/blue) — only 2 left." }),
    });
    const user = userEvent.setup();
    render(<CheckoutForm />);
    await fillAddress(user);
    await user.click(screen.getByRole("button", { name: /place order/i }));
    expect(await screen.findByText(/only 2 left/i)).toBeInTheDocument();
    expect(cartMock.clearCart).not.toHaveBeenCalled();
  });

  it("shows an empty state when the cart is empty", () => {
    cartMock.cart = [];
    render(<CheckoutForm />);
    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run "app/checkout/_components/CheckoutForm.test.js"`
Expected: FAIL — `Failed to resolve import "./CheckoutForm.js"`.

- [ ] **Step 3: Implement `app/api/orders/route.js`**

```js
import { NextResponse } from "next/server";
import { auth } from "@/auth.js";
import { createOrder } from "@/lib/orders/create-order.js";

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "You must be signed in to place an order." }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  const result = await createOrder({
    userId: session.user.id,
    items: body?.items,
    shippingAddress: body?.shippingAddress,
  });
  if (!result.ok) {
    return NextResponse.json({ message: result.message ?? null, errors: result.errors ?? null }, { status: result.status });
  }
  return NextResponse.json({ ok: true, orderId: result.order.id, total: result.order.total }, { status: 201 });
}
```

- [ ] **Step 4: Implement `app/checkout/page.js`**

```js
import { redirect } from "next/navigation";
import { auth } from "@/auth.js";
import CheckoutForm from "./_components/CheckoutForm.js";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const session = await auth();
  // proxy.js already redirects signed-out visitors; this is a defensive guard.
  if (!session?.user) redirect("/login");
  return <CheckoutForm />;
}
```

- [ ] **Step 5: Implement `app/checkout/_components/CheckoutForm.js`**

```js
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/CartProvider.js";
import { cartKey } from "@/lib/cart/cart.js";
import { formatINR } from "@/lib/format.js";
import { validateShippingAddress } from "@/lib/orders/validation.js";
import { computeOrderTotals } from "@/lib/orders/pricing.js";

const ADDRESS_FIELDS = [
  { key: "name", label: "Full name", autoComplete: "name" },
  { key: "line1", label: "Address line 1", autoComplete: "address-line1" },
  { key: "line2", label: "Address line 2 (optional)", autoComplete: "address-line2" },
  { key: "city", label: "City", autoComplete: "address-level2" },
  { key: "state", label: "State", autoComplete: "address-level1" },
  { key: "pincode", label: "PIN code", autoComplete: "postal-code" },
  { key: "phone", label: "Phone", autoComplete: "tel" },
];

export default function CheckoutForm() {
  const router = useRouter();
  const { cart, clearCart } = useCart();
  const [address, setAddress] = useState({});
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const { subtotal, shippingFee, total } = computeOrderTotals(
    cart.map((item) => ({ price: item.price, qty: item.qty }))
  );

  if (cart.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Checkout</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Your cart is empty.</p>
        <Link href="/products" className="underline">
          Shop now
        </Link>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const validation = validateShippingAddress(address);
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({ productId: item.productId, size: item.size, color: item.color, qty: item.qty })),
          shippingAddress: address,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || "Unable to place your order.");
        return;
      }
      clearCart();
      router.push(`/checkout/success?orderId=${data.orderId}`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Checkout</h1>
      <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-8 md:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Shipping address</h2>
          {ADDRESS_FIELDS.map((field) => (
            <div key={field.key}>
              <label className="flex flex-col gap-1 text-sm">
                {field.label}
                <input
                  value={address[field.key] ?? ""}
                  onChange={(e) => setAddress((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  autoComplete={field.autoComplete}
                  className="border border-black/20 px-3 py-2 text-base dark:border-white/25"
                />
              </label>
              {errors[field.key] && <p className="mt-1 text-sm text-red-600">{errors[field.key]}</p>}
            </div>
          ))}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </div>
        <div>
          <h2 className="text-lg font-semibold">Order summary</h2>
          <ul className="mt-4 divide-y divide-black/10 dark:divide-white/15">
            {cart.map((item) => (
              <li key={cartKey(item.productId, item.size, item.color)} className="flex items-center gap-3 py-3">
                <div className="relative h-12 w-12 overflow-hidden rounded bg-zinc-100 dark:bg-zinc-900">
                  <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
                </div>
                <div className="flex-1 text-sm">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-zinc-500">
                    {item.size} / {item.color} x {item.qty}
                  </p>
                </div>
                <span className="text-sm">{formatINR(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatINR(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>{shippingFee === 0 ? "Free" : formatINR(shippingFee)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatINR(total)}</dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={pending}
            className="mt-6 w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {pending ? "Placing order..." : "Place order"}
          </button>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 6: Implement `app/checkout/success/page.js`**

```js
import Link from "next/link";

export const metadata = { title: "Order placed" };

export default async function OrderSuccessPage({ searchParams }) {
  const params = await searchParams;
  const orderId = typeof params?.orderId === "string" ? params.orderId : "";
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Order placed</h1>
      {orderId && <p className="text-sm text-zinc-600 dark:text-zinc-400">Order #{orderId}</p>}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">Your order has been placed.</p>
      <Link href="/account/orders" className="underline">
        View your orders
      </Link>
    </div>
  );
}
```

- [ ] **Step 7: Update `proxy.js`**

Add the order limiter, the checkout redirect, and extend the matcher:

```js
import { NextResponse } from "next/server";
import { auth } from "./auth.js";
import { createRateLimiter } from "./lib/auth/rate-limit.js";

// Best-effort brute-force dampener for the credential callback and signup.
const authLimiter = createRateLimiter({ limit: 20, windowMs: 60_000 });
// Best-effort per-IP dampener for order placement (spam creates junk rows).
const orderLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

export const proxy = auth((req) => {
  const { nextUrl, auth: session } = req;
  const isLoggedIn = !!session?.user;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  if (
    nextUrl.pathname === "/api/auth/callback/credentials" ||
    nextUrl.pathname === "/api/auth/signup"
  ) {
    if (!authLimiter(ip)) {
      return NextResponse.json(
        { message: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }
  }

  if (nextUrl.pathname === "/api/orders" && req.method === "POST" && !orderLimiter(ip)) {
    return NextResponse.json(
      { message: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  if (nextUrl.pathname.startsWith("/account") && !isLoggedIn) {
    const loginUrl = new URL("/login", nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname + nextUrl.search);
    return Response.redirect(loginUrl);
  }

  if (nextUrl.pathname.startsWith("/checkout") && !isLoggedIn) {
    const loginUrl = new URL("/login", nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname + nextUrl.search);
    return Response.redirect(loginUrl);
  }

  if ((nextUrl.pathname === "/login" || nextUrl.pathname === "/signup") && isLoggedIn) {
    return Response.redirect(new URL("/account", nextUrl.origin));
  }
});

export const config = {
  matcher: [
    "/account/:path*",
    "/checkout",
    "/login",
    "/signup",
    "/api/auth/callback/credentials",
    "/api/auth/signup",
    "/api/orders",
  ],
};
```

Notes:
- The matcher entry `"/checkout"` matches only the exact path, so the public `/checkout/success` confirmation is not gated.
- `req.method` is available on the `NextRequest` the auth wrapper passes through; a `GET` to `/api/orders` bypasses the limiter (the route only defines `POST`).

- [ ] **Step 8: Run the unit suite**

Run: `npm test`
Expected: PASS — including the new `CheckoutForm` tests and the coverage gate on `lib/orders/*`.

- [ ] **Step 9: Commit**

```bash
git add app/api/orders/route.js app/checkout proxy.js
git commit -m "feat: add order API and checkout flow"
```

---

### Task 7: Add End-to-End Coverage for Cart and Checkout Flows

**Files:**
- Create: `e2e/cart.spec.js`
- Create: `e2e/checkout.spec.js`
- Modify: `e2e/product-detail.spec.js`

**Interfaces:**
- Consumes: the seeded catalog (Task 1), the cart UI (Task 4), the checkout flow (Task 6), the real dev Mongo DB (`MONGODB_URI`).
- Produces: Playwright specs covering add-to-cart → badge → cart page → qty/remove → empty; guest-cart persistence; signed-out `/checkout` redirect; a signed-in user placing an order → confirmation → cart cleared. The pre-existing storefront specs also now exercise the seeded DB through the swapped data layer.

- [ ] **Step 1: Update `e2e/product-detail.spec.js`**

Replace the first test's name/comment to reflect that add-to-cart is now real (disabled only until a variant is selected):

```js
test("add-to-cart is disabled until a variant is selected", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await expect(page.getByRole("button", { name: /add to cart/i })).toBeDisabled();
});
```

Leave the other two tests unchanged.

- [ ] **Step 2: Write `e2e/cart.spec.js`**

```js
import { test, expect } from "@playwright/test";

test("adding to cart updates the badge and the cart page", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await page.getByRole("button", { name: "30" }).click();
  await page.getByRole("button", { name: "blue" }).click();
  await page.getByRole("button", { name: /add to cart/i }).click();

  await expect(page.getByRole("link", { name: /cart \(1\)/i })).toBeVisible();

  await page.getByRole("link", { name: /cart \(1\)/i }).click();
  await expect(page.getByRole("heading", { name: /your cart/i })).toBeVisible();
  await expect(page.getByText("Slim Fit Jeans")).toBeVisible();
  await expect(page.getByText("30 / blue")).toBeVisible();
});

test("cart quantities can be adjusted and items removed", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await page.getByRole("button", { name: "30" }).click();
  await page.getByRole("button", { name: "blue" }).click();
  await page.getByRole("button", { name: /add to cart/i }).click();
  await page.getByRole("link", { name: /cart \(1\)/i }).click();

  await page.getByRole("button", { name: /increase quantity/i }).click();
  await expect(page.getByRole("link", { name: /cart \(2\)/i })).toBeVisible();

  await page.getByRole("button", { name: /remove item/i }).click();
  await expect(page.getByText(/your cart is empty/i)).toBeVisible();
});

test("the cart persists across page reloads", async ({ page }) => {
  await page.goto("/products/slim-fit-jeans");
  await page.getByRole("button", { name: "30" }).click();
  await page.getByRole("button", { name: "blue" }).click();
  await page.getByRole("button", { name: /add to cart/i }).click();

  await page.reload();
  await expect(page.getByRole("link", { name: /cart \(1\)/i })).toBeVisible();
});
```

- [ ] **Step 3: Write `e2e/checkout.spec.js`**

```js
import { test, expect } from "@playwright/test";

// Serial so the throwaway signups do not contend for the dev server/DB.
test.describe.configure({ mode: "serial" });

function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signup(page) {
  await page.goto("/signup");
  await page.getByLabel(/name/i).fill("E2E Shopper");
  await page.getByLabel(/email/i).fill(uniqueEmail());
  await page.getByLabel(/password/i).fill("longenough");
  await page.getByRole("button", { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/account$/);
}

test("signed-out visitors are redirected from /checkout to /login", async ({ page }) => {
  await page.goto("/checkout");
  await expect(page).toHaveURL(/\/login/);
});

test("a signed-in user can place an order", async ({ page }) => {
  await signup(page);

  // Build a cart first; the guest cart persists in localStorage across sign-in.
  await page.goto("/products/slim-fit-jeans");
  await page.getByRole("button", { name: "30" }).click();
  await page.getByRole("button", { name: "blue" }).click();
  await page.getByRole("button", { name: /add to cart/i }).click();

  await page.goto("/checkout");
  await page.getByLabel(/full name/i).fill("E2E Shopper");
  await page.getByLabel(/address line 1/i).fill("12 MG Road");
  await page.getByLabel(/city/i).fill("Bengaluru");
  await page.getByLabel(/state/i).fill("Karnataka");
  await page.getByLabel(/pin code/i).fill("560001");
  await page.getByLabel(/phone/i).fill("9876543210");
  await page.getByRole("button", { name: /place order/i }).click();

  await expect(page).toHaveURL(/\/checkout\/success\?orderId=/);
  await expect(page.getByRole("heading", { name: /order placed/i })).toBeVisible();

  // Cart is cleared after the order.
  await page.goto("/cart");
  await expect(page.getByText(/your cart is empty/i)).toBeVisible();
});
```

- [ ] **Step 4: Run the full unit + e2e suites**

Run: `npm test`
Expected: PASS, coverage ≥80% on `lib/**` + `models/**`.

Run: `npm run test:e2e`
Expected: PASS — `pretest:e2e` seeds the DB first, then all specs run. This validates the catalog swap end-to-end (home/catalog/product-detail now read seeded Mongo) plus the new cart and checkout flows.

- [ ] **Step 5: Commit**

```bash
git add e2e/cart.spec.js e2e/checkout.spec.js e2e/product-detail.spec.js
git commit -m "test: add end-to-end coverage for cart and checkout flows"
```

---

## Self-Review

Checked against the spec (`docs/superpowers/specs/2026-08-07-phase4-cart-checkout-design.md`):

1. **Spec coverage**
   - Catalog mock→real swap (design §Catalog swap): Tasks 1 + 2.
   - Cart state (Context + useReducer + localStorage, §Cart state): Tasks 3 + 4.
   - Add/remove/update cart UI (§Storefront wiring): Task 4.
   - Checkout form + `/checkout` protection (§Checkout and order creation): Task 6.
   - Order created in DB, pending, no payment: Tasks 5 + 6.
   - Shipping fee rule, rate limiting, security: Tasks 5 + 6.
   - Unit + e2e coverage bar: Tasks 3–7.

2. **Placeholder scan** — every step has concrete code; no TBD/TODO or "add appropriate handling".

3. **Type consistency**
   - `cartKey`/`addItem`/`updateQty`/`removeItem`/`cartSubtotal`/`cartCount` match across Task 3 (definitions) and Task 4 (provider, cart page, checkout).
   - Cart item shape `{ productId, slug, name, price, image, size, color, qty, stock }` is produced by `AddToCartButton` (Task 4) and consumed consistently by the cart page and `CheckoutForm` (Tasks 4, 6).
   - `validateShippingAddress`/`validateOrderItems`/`computeOrderTotals`/`createOrder` signatures match between Task 5 (definitions) and Task 6 (API + form).
   - `createOrder` result shape `{ ok, status, message?, errors?, order?: { id, total } }` matches how the route reads it.

Known accepted trade-offs (documented in the design doc): `/checkout/success` is public; stock is not decremented until Phase 5; a single `getProductBySlug` call per metadata+page render in Task 2 (two DB queries per product-detail request — fine at this scale, Phase 7 optimizes).
