# Phase 4 — Cart & Checkout Design

**Date:** 2026-08-07
**Status:** Draft (pending user review)
**Branch:** `main` (same working branch as Phases 1–3; integration into `feat/phase1-foundation` happens at PR time)

## Context

Phase 3 shipped auth (signup/login, account pages, auth-aware header) over the existing
foundation. The storefront catalog (`lib/catalog/*`) still serves **mock data** — the
"mock data first, then real" swap promised in Phase 2 was deferred. `MONGODB_URI` is now set
and auth e2e already hits the real dev Atlas DB.

Phase 4 (spec §8.4) builds **cart & checkout**: add/remove/update cart, checkout form, order
created in DB (no payment yet). Because `Order.items[].product` is an ObjectId ref to a Mongo
`Product` doc, a real order needs real product documents — so Phase 4 also lands the deferred
mock→real catalog swap as its foundation. **This swap was explicitly confirmed with the user.**

Phase 4 does **not** build Razorpay (Phase 5), admin (Phase 6), stock decrement on order
(payment-confirmed, Phase 5), order-history listing (Phase 5/6), address book UI (deferred),
or SEO (Phase 7).

## Decisions (confirmed with user)

| Decision | Choice | Rationale |
|---|---|---|
| Catalog data source | **Swap storefront to Mongo now** (seed + query via models) | Orders reference real `Product` docs; fulfills Phase 2's deferred "then real"; unblocks Phase 5/6. The data-access seam was built for exactly this swap |
| Cart state | React Context + `useReducer`, persisted to `localStorage` | Spec allows Context or Zustand; no new dependency, pure reducer helpers are unit-testable, consumers are few (add button, badge, cart page, checkout) |
| Cart persistence | Client-only until checkout | Per spec: "persisted to the DB at checkout" |
| Checkout auth | Sign-in required (`/checkout` added to `proxy.js`) | `Order.user` is required; guests cart but must log in to check out |
| Order prices | Server-authoritative from DB products | Never trust client-cart prices; cart stores a display snapshot only |
| Shipping fee | Flat ₹99, free when **subtotal** ≥ ₹1999 (constants) | Simple, production-realistic; tunable in `lib/orders/constants.js` |
| Stock at order | Validated against live DB, **not decremented** | Decrement belongs to payment success (Phase 5); pre-payment decrement would leak inventory on abandoned orders |
| Order terminal state | Minimal `/checkout/success?orderId=` confirmation | Order-history listing deferred; no `GET /api/orders/[id]` UI yet |
| Address book | Deferred (order snapshots the address) | `User.addresses` stays defined but unused; no saved-addresses UI this phase |
| Stock snapshots in cart | `stock` stored per item, caps qty in UI | Display-time hint; server re-validates at order creation |

## Architecture

New directories: `lib/cart/`, `lib/orders/`, `app/cart/`, `scripts/seed.js`. No new dependencies.

```
scripts/
  seed.js                         # idempotent upsert of categories + products into Mongo
lib/
  cart/
    cart.js                       # PURE: cartKey, addItem, updateQty, removeItem, cartSubtotal, cartCount
    storage.js                    # loadCart() / saveCart() — localStorage with SSR guard
  orders/
    constants.js                  # FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD
    validation.js                 # PURE: validateShippingAddress, validateOrderInput
    pricing.js                    # PURE: computeOrderTotals(items) -> { subtotal, shippingFee, total }
    create-order.js               # createOrder({ userId, items, shippingAddress }) — DB resolve + validate + create
components/
  CartProvider.js                 # client provider: { cart, addItem, updateQty, removeItem, clearCart, count, subtotal }
  CartLink.js                     # client: header cart badge (count -> /cart)
app/
  cart/
    page.js                       # client cart page
  checkout/
    page.js                       # server: auth() + redirect, renders CheckoutForm
    _components/CheckoutForm.js   # client: address fields + order summary + submit
  checkout/success/page.js        # server: reads searchParams.orderId, minimal confirmation
  products/[slug]/_components/
    AddToCartButton.js            # enabled when variant selected + in stock; addItem via useCart
```

### Catalog swap

`lib/catalog/products.js` and `categories.js` switch their internals to Mongoose queries over
`Product`/`Category` (via `lib/db.js`) and become **async**. They keep the outward shape pages
already consume: products are returned as `{ id: String(_id), name, slug, description, price,
compareAtPrice, category: <slug>, variants: [{size,color,stock}], sizes, colors, images,
isActive, createdAt }`. The `category` ref is resolved to its slug (`.populate("category")`),
so the existing `filterProducts`/`sortProducts`/`paginate` pure functions in `query.js` keep
working unchanged (small dataset — filtering in JS is fine). `getCategories()` likewise
becomes async over `Category`.

Call sites add `await`: `app/page.js` (featured + categories), `app/products/page.js`
(facets + products), `app/products/[slug]/page.js` (product + metadata).

`scripts/seed.js` upserts the Phase 2 seed dataset into Mongo:
- Categories by `slug` (`findOneAndUpdate`, upsert).
- Products by `slug`, mapping `category` slug → the Category `_id`; `variants` written as-is
  (the Product `pre("validate")` hook derives `sizes`/`colors`); `images` keep the local
  `/placeholders/*.svg` paths (no `remotePatterns` needed yet); `createdAt` is carried over
  from the seed so "newest" ordering stays deterministic.
- Re-runnable: the same command is safe to run any number of times.

npm scripts: `"seed": "node scripts/seed.js"` and `"pretest:e2e": "npm run seed"` (npm runs
`pre<name>` automatically) so Playwright always runs against seeded data.

Data-access unit tests become **contract tests**: `vi.mock("@/lib/db.js")` +
`vi.mock("@/models/Product.js")` / `@/models/Category.js`, feed in-memory fixtures shaped like
real docs (with `_id`), and assert the mapping + behavior (active-only, category-slug
resolution, pagination envelope, featured ordering). This mirrors the `registerUser` test
pattern. `mock-data.js` remains the seed source and its shape-consistency tests stay.

### Cart state

- `lib/cart/cart.js` — pure, immutable helpers. `addItem(cart, item)` merges by
  `productId:size:color` (increments qty, capped at the item's `stock` snapshot); `updateQty`
  clamps to `[1, stock]`; `removeItem` filters by key; `cartSubtotal`/`cartCount` are fold
  functions. All return new arrays/objects.
- `lib/cart/storage.js` — `loadCart()` returns `[]` when `window` is undefined or parse
  fails; `saveCart(cart)` writes `JSON.stringify` under `"bfd-cart"`.
- `app/cart/CartContext.js` (client) — `useReducer` over the pure helpers; lazy-initializes
  from `loadCart()`; `useEffect` persists on change; exposes the stable API. Mounted in the
  root `app/layout.js` by wrapping `{children}` (the server layout stays async and keeps
  reading `auth()` for the Header).
- Cart item: `{ productId, slug, name, price, image, size, color, qty, stock }`.

### Storefront wiring

`VariantSelector` owns size/color selection (unchanged) and now passes the selected
`(size, color)` down to `AddToCartButton`, which is enabled only when a variant is selected
and `stock > 0`. On click it calls `useCart().addItem(product, size, color)` and shows a brief
"Added" state. `components/CartLink.js` (client) reads `useCart().count` and renders a link
to `/cart` with a count badge; `components/Header.js` renders it next to Account/Login.

The `/cart` page (client) reads `useCart()` and renders line items (image, name → product
link, size, color, unit price, qty `+`/`−`, remove, line total), the subtotal, a
"Proceed to checkout" link, and an empty state with a "Shop now" link.

### Checkout and order creation

`proxy.js` adds `/checkout` to the matcher (signed-out → `/login?callbackUrl=/checkout`);
`/checkout/page.js` also does a defensive `auth()` + `redirect("/login")`. The server page
renders `CheckoutForm` (client): shipping address (name, line1, line2 optional, city, state,
pincode, phone) + an order summary from the cart. On submit it POSTs
`{ items: [{ productId, size, color, qty }], shippingAddress }` to `/api/orders`; on 201 it
calls `clearCart()` and routes to `/checkout/success?orderId=`. A light per-IP rate limit on
`/api/orders` is added to `proxy.js` (same `createRateLimiter` pattern as auth).

`POST /api/orders`:
1. Require `session.user.id` → 401 otherwise.
2. `validateOrderInput` (items non-empty; each `productId` a valid ObjectId string,
   `size`/`color` non-empty strings, `qty` integer ≥ 1) and `validateShippingAddress`
   (all required fields non-empty) → 400 with field errors.
3. Fetch all item products in one query (`Product.find({ _id: { $in: ids }, isActive: true })`).
   For each item, find its `{size, color}` variant; missing or `stock < qty` → 400 with a
   specific message (e.g. "Slim Fit Jeans (30/blue) — only 6 left."). Unit price comes from
   the DB product, never the client.
4. `computeOrderTotals` → subtotal, shipping fee (flat ₹99, free ≥ ₹1999), total.
5. `Order.create({ user, items, shippingAddress, subtotal, shippingFee, total,
   paymentStatus: "pending", orderStatus: "placed" })`.
6. 201 `{ ok: true, orderId, total }`.

`createOrder()` lives in `lib/orders/create-order.js` (testable with mocked models/db),
following the `registerUser` shape (`{ ok, status, message?, order? }`).

`/checkout/success/page.js` reads `searchParams.orderId` and renders a minimal confirmation
("Order placed" + id + link to `/account`). No order-data fetch (listing is later).

## Error handling

- **Add to cart:** button disabled until a variant is selected; out-of-stock combos are
  disabled by `VariantSelector` (existing behavior). Server re-validates at order time.
- **Checkout form:** per-field inline errors from `validateShippingAddress` (client-side,
  mirrored by the API). Network/server failure → generic inline message.
- **Order API:** 401 unauthenticated; 400 validation (field errors) or unavailable variant
  (specific message); 500 generic — no stack traces leak to the client.
- **Storage:** corrupted `localStorage` JSON falls back to an empty cart.

## Security

- Prices, stock, and variant availability are resolved **server-side from the DB**; the API
  never trusts cart contents beyond product/size/color/qty.
- `/checkout` and `POST /api/orders` require an authenticated session; `proxy.js` plus a
  defensive `redirect` in the page enforce it.
- Per-IP rate limit on `/api/orders` (best-effort, same serverless caveat as auth).
- `validateOrderInput` rejects non-string/non-integer payloads before any query runs.
- No secrets touched: shipping constants are not secrets.

## Testing (TDD, 80% coverage bar on `lib/**` + `models/**`)

- **Unit (Vitest + RTL):**
  - `lib/cart/cart.js` — add merge/cap, updateQty clamp, remove, subtotal, count.
  - `lib/cart/storage.js` — round-trip via jsdom localStorage; SSR guard; corrupt JSON → [].
  - `lib/orders/validation.js` — each address field rule; item rule (empty, bad id, qty, size/color).
  - `lib/orders/pricing.js` — subtotal; fee below/at/above threshold.
  - `lib/orders/create-order.js` — happy path creates a pending order with DB prices; missing
    product → error; unavailable variant → error; insufficient stock → error (mocked db/models).
  - `lib/catalog/products.js` + `categories.js` — contract tests with mocked models.
  - Components — `AddToCartButton` (disabled without selection, adds via mocked context,
    "Added" feedback); `CartLink` (count badge); cart page (render items, qty, remove, empty
    state); `CheckoutForm` (validation, submit → POST → clearCart + route); updated `Header`
    test (renders CartLink).
- **E2E (Playwright, seeded DB):**
  - Existing storefront specs stay green after the catalog swap.
  - Cart: add to cart → badge increments → cart page lists the item → qty +/- → remove → empty
    state → sign-in persistence of a guest cart across pages.
  - Checkout: signed-out `/checkout` redirects to `/login`; signed-in places an order
    (address form) → confirmation page; cart is cleared; an order row exists in the DB.

## Build order (atomic commits on `main`)

1. `feat: seed products and categories into MongoDB` — `scripts/seed.js`, npm scripts
2. `feat: switch catalog data layer to MongoDB` — async `products.js`/`categories.js`, pages
   `await`, contract tests
3. `feat: add cart state, storage, and reducer helpers` — `lib/cart/*` + unit tests
4. `feat: wire add-to-cart, cart badge, and cart page` — `AddToCartButton`, `CartLink`,
   `Header`, `/cart` + component tests
5. `feat: add order validation, pricing, and create-order service` — `lib/orders/*` + unit tests
6. `feat: add order API and checkout flow` — `POST /api/orders`, `/checkout`, `/checkout/success`,
   `proxy.js` + component tests
7. `test: add end-to-end coverage for cart and checkout flows` — e2e specs

## Out of scope (later phases)

Razorpay + webhook (Phase 5), stock decrement on payment (Phase 5), order-history listing
(Phase 5/6), admin product/order CRUD + seeding of an admin user (Phase 6), address book UI
(`User.addresses` management), saving cards/UPI, guest checkout, saved carts across devices,
SEO (Phase 7).
