# Phase 2 — Storefront Core Design

**Date:** 2026-08-05
**Status:** Approved
**Branch:** `feat/phase2-storefront-core`

## Context

Phase 1 scaffolded Next.js 16 (App Router, plain JS) + Tailwind v4, wired a serverless-safe
Mongoose connection (`lib/db.js`), and defined the `User`/`Product`/`Order`/`Category` models.
The app currently renders only a placeholder home. Phase 2 (Storefront core, spec §8.2) builds
the customer-facing catalog and product detail — "mock data first, then real" — plus a real home.

Phase 2 does **not** build cart behavior (Phase 4), auth/account (Phase 3), admin (Phase 6),
Razorpay (Phase 5), image upload (Phase 6), or full SEO (Phase 7).

## Decisions (confirmed with user)

| Decision | Choice | Rationale |
|---|---|---|
| Mock→real seam | Data-access module with mock behind it | Pages call a stable API; swapping to Mongo later rewrites one module, no page edits. No Atlas URI needed for Phase 2 |
| Rendering | React Server Components read `searchParams` and call the data layer directly | Idiomatic App Router SSR for filtered catalogs; API routes deferred until client/admin need them |
| Catalog features | Filters + sort + pagination | Production-realistic for a real store |
| Filter selection | Single-select per facet (Phase 2) | Simpler query state; extendable to multi later |
| Product detail interactivity | Full size/color variant selector with per-variant stock; Add-to-Cart present but disabled ("Cart coming soon") | Page looks complete; Phase 4 only wires the click |
| Home page | Hero + featured products + category shortcuts | A real front door using the same data layer |
| Page size | 12 | Reasonable grid density |
| Header | Store name (→`/`) + "Shop" (→`/products`); cart/account icons deferred | Avoids dead links to unbuilt pages |

## Data layer — the mock→real seam

Pages never import mock data directly; they import from the data-access API only.

```
lib/
  catalog/
    mock-data.js    # arrays of products + categories, shaped exactly like the Mongoose docs
    query.js        # PURE functions: filterProducts, sortProducts, paginate
    products.js     # data-access API the pages call
    categories.js   # getCategories()
  format.js         # formatINR(rupees) -> "₹1,299"
```

`query.js` holds pure, side-effect-free functions unit-tested in isolation:
- `filterProducts(products, { category, size, color, minPrice, maxPrice })`
- `sortProducts(products, sort)`
- `paginate(items, page, pageSize)` → `{ items, total, page, pageSize, totalPages }`

`products.js` composes them over `mock-data.js` and exposes the stable API:
- `getProducts({ category, size, color, minPrice, maxPrice, sort, page })`
  → `{ items, total, page, pageSize, totalPages }` (active products only)
- `getProductBySlug(slug)` → product or `null` (null for missing **or** inactive)
- `getFeaturedProducts(limit)` → newest active products
- `getFilterFacets()` → `{ categories, sizes, colors }` available for the filter UI
- `getCategories()` (from `categories.js`)

**Swapping to MongoDB later touches only `products.js`/`categories.js` internals** — they will
use the existing `Product`/`Category` models via `lib/db.js`, keeping the same signatures. The
data-layer unit tests are the contract that swap must satisfy.

### Mock data shape

Each mock product mirrors a lean `Product` document: `id` (stable string), `name`, `slug`,
`description`, `price` (INR rupees, Number), optional `compareAtPrice`, `category` (category
slug for mock; an ObjectId ref in the real model), `variants[]` (`{ size, color, stock }`),
derived `sizes[]`/`colors[]`, `images[]` (local placeholder paths), `isActive`, `createdAt`
(ISO string, for `newest` sort). ~15–20 products across ~4 categories, a mix of in/out-of-stock
variants and some with `compareAtPrice`, so every UI state has coverage.

## Routes & structure (folder-by-feature)

```
app/
  layout.js                  # wraps children in <Header/> and <Footer/>
  page.js                    # HOME
  products/
    page.js                  # CATALOG (server component, reads searchParams)
    loading.js               # skeleton grid during navigation
    [slug]/page.js           # DETAIL (notFound() if missing/inactive)
    _components/             # route-scoped client components
      FilterSidebar.js
      SortControl.js
      Pagination.js
      VariantSelector.js
      AddToCartButton.js
components/                  # cross-cutting UI
  Header.js
  Footer.js
  ProductCard.js
  ProductGrid.js
```

Client components are only those needing interactivity (`FilterSidebar`, `SortControl`,
`Pagination`, `VariantSelector`, `AddToCartButton`). Everything else is a Server Component.

## Catalog `/products`

**URL is the single source of state** (shareable, SSR-friendly). The server component reads
`searchParams`, calls `getProducts(...)`, and renders `ProductGrid`. Client controls rewrite the
URL (`useRouter().replace` with new `URLSearchParams`); the server re-renders with fresh data.

- **Filters** (`?category=&size=&color=&minPrice=&maxPrice=`): single-select per facet. Facet
  options come from `getFilterFacets()`. Only `isActive` products are shown; out-of-stock
  products remain listed but are badged.
- **Sort** (`?sort=`): `newest` (default), `price-asc`, `price-desc`.
- **Pagination** (`?page=`, 1-based, size 12): prev/next + page numbers, preserving other params.
- **Boundary validation:** non-numeric/negative price params ignored; `page` clamped to
  `[1, totalPages]`; unknown `sort` falls back to default. Parsing/clamping lives in a small
  helper so it is unit-tested, not scattered in the page.
- **Empty state:** "No products match your filters." + a clear-filters link.

## Product detail `/products/[slug]`

Server-rendered via `getProductBySlug`; `notFound()` (404) when missing or inactive. Renders the
image gallery (first image primary), name, price in ₹ with a struck-through `compareAtPrice` when
present, description, and a category link back to the filtered catalog.

`VariantSelector` (client) selects size and color, driven by the product's `variants[]`:
combinations with `stock === 0` are disabled, and the selected variant's stock renders as
"In stock" / "Only N left" (low-stock threshold: `stock <= 5`) / "Out of stock". `AddToCartButton` (client) is rendered
but disabled with a "Cart coming soon" label; Phase 4 replaces the disabled state with the cart
action. `generateMetadata` sets a basic per-product `<title>`; full SEO is Phase 7.

Rendering is dynamic (per request); SSG/ISR is a Phase 7 optimization.

## Home `/`

- **Hero:** static banner with store name, a short tagline, and a CTA linking to `/products`.
- **Featured:** `getFeaturedProducts(8)` rendered with `ProductGrid`.
- **Categories:** `getCategories()` rendered as shortcut cards linking to
  `/products?category=<slug>`.

## Images, currency, layout

- **Images:** a small set of bundled SVG placeholders in `/public` cycled across mock products —
  no external image hosts, so no `next/image` `remotePatterns` config is required yet. When real
  Cloudinary URLs arrive (Phase 6), add `remotePatterns` then.
- **Currency:** `formatINR` uses `Intl.NumberFormat('en-IN', { style: 'currency', currency:
  'INR', maximumFractionDigits: 0 })`.
- **Layout:** `Header` (store name → `/`, "Shop" → `/products`) and a minimal `Footer` (store
  name + copyright). Cart/account entry points are deferred to their phases to avoid dead links.
  Mobile-responsive by default via Tailwind.

## Testing (TDD, 80% coverage bar)

Coverage `include` extends to `lib/**` and the new component/`app` units under test.

- **Unit (Vitest + RTL):**
  - `query.js` — each filter facet, filter combinations, empty results; each sort order;
    `paginate` bounds and clamping.
  - `format.js` — `formatINR` formatting.
  - `products.js` — `getProducts` pagination shape and active-only filtering; `getProductBySlug`
    found / inactive / missing; `getFeaturedProducts`; `getFilterFacets`.
  - Query-param parse/clamp helper — invalid price, out-of-range page, unknown sort.
  - Components — `ProductCard` (price, struck-through compareAtPrice, out-of-stock badge);
    `VariantSelector` (disables out-of-stock combos, reflects selected stock);
    `Pagination` (builds correct hrefs preserving params).
- **E2E (Playwright):**
  - Catalog: `/products` renders a grid; applying a category filter (via URL and via UI click)
    updates the grid; changing sort reorders; pagination navigates.
  - Detail: clicking a product opens its detail page; selecting a variant updates stock display;
    Add-to-Cart is disabled.
  - Home: hero + featured render; a category shortcut navigates to the filtered catalog.

## Build order (atomic commits on `feat/phase2-storefront-core`)

1. `feat: add catalog data layer with mock data` — `lib/catalog/*`, `lib/format.js` + unit tests
2. `feat: add shared layout and product card` — `components/*`, `layout.js` wrap + tests
3. `feat: add product catalog page with filters, sort, and pagination`
4. `feat: add product detail page with variant selector`
5. `feat: build home page with hero, featured products, and categories`
6. `test: add end-to-end coverage for storefront flows`

## Out of scope (later phases)

Real Mongo-backed queries (isolated swap once `MONGODB_URI` is set), cart add/remove/update
(Phase 4), auth/account (Phase 3), admin (Phase 6), Razorpay (Phase 5), image upload (Phase 6),
SEO/sitemap and SSG/ISR (Phase 7), multi-select filters, reviews/ratings, and wishlist
(post-Phase 8).
