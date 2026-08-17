# Balaji Fancy Dress — Phased Roadmap (spec → full-stack build)

> **For Hermes:** This is the master roadmap. Implement phase-by-phase using the
> `subagent-driven-development` skill. Each phase below expands into its own
> bite-sized plan (tasks + complete code + tests) before coding starts.

**Goal:** Turn the existing BFD-app (a sale-only clothing store, Phases 1–7
shipped) into the full Balaji Fancy Dress business: products that can be
**bought, rented, or custom-made**, a rental engine that prevents double-booking,
custom-manufacturing requests, wishlist, reviews, offers/coupons, a rental-aware
admin, and a fancy-dress storefront — designed as one connected
frontend + backend + database system (spec §44–§68).

**Architecture:** Keep the current monolith — Next.js 16 App Router + React 19,
plain JavaScript, Tailwind v4, MongoDB Atlas + Mongoose, Auth.js v5 (RBAC via
`User.role`), Razorpay. Backend = Next.js route handlers under `app/api/*`;
business logic lives in `lib/**` (pure, testable) and is the source of truth
(spec §62). No new backend technology — the spec is "tech-independent" but this
repo is already committed to this stack (§67), so we stay on it.

**Tech Stack:** Next.js 16.3, React 19, Tailwind v4, Mongoose 8, Auth.js v5
(`next-auth`), bcryptjs, Razorpay, Vitest + Testing Library + Playwright (existing).

---

## 0. Current state (what already exists)

- **Storefront (buy):** `app/page.js`, `app/products`, `app/products/[slug]`,
  search via `lib/catalog/*`, cart `lib/cart/cart.js` + `components/CartProvider.js`.
- **Auth:** `lib/auth/*`, `app/login`, `app/signup`, `app/account`, `requireAdmin()` RBAC.
- **Checkout/payments (buy):** `app/checkout`, `app/api/payment/*`, `lib/orders/*`,
  `models/Order.js` (buy items only).
- **Admin:** `app/admin/*` (products, categories, orders, dashboard), `app/api/admin/*`.
- **Polish:** `app/loading.js`, `app/error.js`, `app/not-found.js`, `sitemap.js`, `robots.js`.
- **Models:** `User` (name/email/passwordHash/role/addresses), `Product`
  (variants = size/color/stock — **sale only**), `Category` (name/slug/description),
  `Order` (buy items only).

**The gap:** nothing is rental-aware, custom-aware, wishlist/review/coupon-aware,
or fancy-dress-domain-aware (no age range, character type, occasion, gender,
rental price, security deposit). The product model must evolve (see §2).

---

## 1. Key architectural decisions (please confirm)

These are the only genuinely forking choices. My recommended option is listed
first; I'll proceed with the recommendation unless you redirect.

1. **Product model evolution (schema change — flag per CLAUDE.md).**
   Recommendation: *extend* `Product` additively — add `fulfillment`
   (`{ sale, rental }`), `rentalPricePerDay`, `securityDeposit`, `characterType`,
   `occasion[]`, `gender`, `ageGroup[]`, `material`, `includedItems[]`, `tags[]`,
   and split each variant's stock into `saleStock` + `rentalStock`. Existing sale
   products keep working (sale=true, rental=false, rentalStock=0). No destructive
   migration; old `stock` field is remapped to `saleStock` in a one-time seed step.
   *Alternative:* new `Costume` model + keep `Product` for buy — rejected (duplication,
   spec §47 forbids duplicating a product just because it can be rented).

2. **Custom costumes = separate flow, not a product mode.** Recommendation: a
   `CustomRequest` entity + global "Request a custom costume" form; products may
   also carry `customAvailable: true` to surface "we can make this character."
   *Alternative:* treat custom as a 3rd product `fulfillment` mode — heavier, and
   custom has no fixed price/inventory, so a request lifecycle fits better.

3. **Keep existing buy cart/checkout, extend it.** Rental lines ride in the same
   cart with a `mode: 'rent'` + `startDate`/`returnDate`; checkout computes both
   buy totals and rental totals (rental = price/day × days + security deposit).

4. **Seed data:** replace the generic clothing seed with Balaji fancy-dress seed
   (Krishna, Police, Superhero, etc.) in the Phase 8 seed step.

---

## 2. Target data model (schemas — the crux)

### 2.1 `models/Product.js` (EXTEND — additive)
```js
// Variant gains rentalStock; product gains fulfillment + fancy-dress fields.
const variantSchema = new Schema({
  size:    { type: String, required: true, trim: true },
  color:   { type: String, required: true, trim: true },
  saleStock:   { type: Number, required: true, min: 0, default: 0 }, // consumed on purchase
  rentalStock: { type: Number, required: true, min: 0, default: 0 }, // pool for rentals
}, { _id: true });

const productSchema = new Schema({
  name, slug, description,                  // unchanged
  price, compareAtPrice,                    // sale price (unchanged)
  category: { ref: 'Category' },            // unchanged (now fancy-dress taxonomy)
  fulfillment: {                            // NEW: which business modes apply
    sale:  { type: Boolean, default: true },
    rental:{ type: Boolean, default: false },
  },
  rentalPricePerDay: { type: Number, min: 0 },   // NEW
  securityDeposit:   { type: Number, min: 0 },   // NEW
  characterType: { type: String, trim: true },   // NEW e.g. mythological/superhero
  occasion:     { type: [String], default: [] }, // NEW e.g. school/festival
  gender:  { type: String, enum: ['kids','boys','girls','men','women','unisex'] },
  ageGroup: { type: [String], default: [] },     // NEW e.g. '1-3','4-6'
  material: { type: String, trim: true },
  includedItems: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  customAvailable: { type: Boolean, default: false },
  badges: { type: [String], default: [] },       // new/bestseller/rental...
  isActive: { type: Boolean, default: true },
  variants: [variantSchema],
  sizes, colors,                            // derived from variants (unchanged hook)
  images: [String],
}, { timestamps: true });
```
Keep the existing `pre('validate')` facet-derivation hook. `saleStock` replaces
old `stock` semantically (old `stock` → seed-migrated into `saleStock`).

### 2.2 `models/RentalReservation.js` (NEW)
```js
const rentalItemSchema = new Schema({
  product:  { ref: 'Product', required: true },
  variant:  { type: Schema.Types.ObjectId, required: true }, // which variant booked
  qty:      { type: Number, required: true, min: 1 },
  pricePerDay: { type: Number, required: true, min: 0 },      // snapshot
}, { _id: true });

const rentalSchema = new Schema({
  user:        { ref: 'User', required: true },
  items:       { type: [rentalItemSchema], required: true,
                 validate: [(a)=>a.length>0, 'At least one item'] },
  startDate:   { type: Date, required: true },
  returnDate:  { type: Date, required: true },
  securityDeposit: { type: Number, required: true, min: 0 },
  rentalSubtotal:  { type: Number, required: true, min: 0 }, // price/day*qty*days
  total:           { type: Number, required: true, min: 0 }, // subtotal+deposit
  paymentStatus: { type: String, enum: ['pending','paid','failed'], default: 'pending' },
  reservationStatus: { type: String, enum: [
    'pending','confirmed','ready','out','returned','late','damaged','cancelled','completed'
  ], default: 'pending' },
  pickupMethod: { type: String, enum: ['store','delivery'], default: 'store' },
  returnStatus: { type: String, enum: ['pending','returned','late','damaged'] },
  damageNotes: { type: String },
  razorpayOrderId: String, razorpayPaymentId: String,
}, { timestamps: true });
```
**Availability rule (server-side, spec §50):** for a variant with
`rentalStock = N`, available units over `[start, return]` =
`N − Σ(reserved qty for that variant where status ∈ active AND date ranges overlap)`.
A reservation is "active/overlapping" if `reservationStatus` ∈
{pending, confirmed, ready, out} AND `startDate ≤ requestedReturn` AND
`returnDate ≥ requestedStart`. Never trust client math.

### 2.3 `models/CustomRequest.js` (NEW) — lifecycle New→Reviewing→Contacted→
QuotationSent→Approved→InProduction→Ready→Delivered→Completed / Cancelled.
Fields: user, characterName, description, eventType, eventDate, qty, ageGroup,
sizeOrMeasurements, budget, referenceImages[], deliveryRequirement, status,
adminNotes, quotation, finalPrice.

### 2.4 `models/Wishlist.js` (NEW) — `{ user, products: [Product refs] }`,
unique per user, dedupe on add.

### 2.5 `models/Review.js` (NEW) — `{ user, product, order?, rating(1-5),
text, images[], status: ['pending','approved','rejected'], verifiedPurchase }`.
Admin moderates (status gate).

### 2.6 `models/Coupon.js` (NEW) — code, discountType(pct|flat), discountValue,
minOrder, maxDiscount, appliesToProducts[], appliesToCategories[], start, expiry,
usageLimit, userUsageLimit, active. Validated server-side only.

### 2.7 `models/User.js` (EXTEND) — add `phone` (+ OTP later), keep `role`
customer|admin|staff (add `staff` per spec §46). Addresses already present.

### 2.8 `models/Order.js` (EXTEND) — add `rentalItems` ref to RentalReservation OR
keep rentals in their own collection and link `order.rentals: [RentalReservation]`.
Recommendation: rentals stay in `RentalReservation`; a "paid" rental may optionally
create a lightweight `Order` of type `rental` for unified receipting. Keep buy
`items` as-is. Add `coupon` snapshot + `discount` to Order.

---

## 3. API surface (new routes)

- `GET /api/products` — already exists; extend filters: `mode=sale|rental`,
  `characterType`, `occasion`, `gender`, `ageGroup`, `available`.
- `GET /api/products/:slug` — add rental info + variant availability.
- `GET /api/rentals/availability?product&variant&start&return` →
  `{ available, reservedQty, remaining }` (spec §49/§63).
- `POST /api/rentals/reserve` — validate availability server-side, create
  `RentalReservation` (spec §60).
- `GET|PATCH /api/rentals` + `GET /api/rentals/:id` (customer + admin).
- `POST|GET|DELETE /api/wishlist` (+ `/:productId`).
- `POST /api/reviews`, `GET /api/products/:slug/reviews`, `PATCH /api/admin/reviews/:id`.
- `POST /api/custom-requests`, `GET /api/custom-requests`, `GET|PATCH /api/custom-requests/:id`.
- `POST /api/coupons/validate`, `POST /api/coupons/apply`.
- `GET /api/me/rentals`, `GET /api/me/upcoming-rentals`.
- Admin: `GET /api/admin/rentals` (calendar feed), `PATCH /api/admin/rentals/:id`,
  `GET /api/admin/custom-requests`, `GET /api/admin/coupons`, `GET /api/admin/reviews`,
  `GET /api/admin/rental-calendar` (costume×date grid).
- Auth: extend signup with phone; later `POST /api/auth/otp`.

---

## 4. Phase breakdown (new phases 8–16)

> Each phase: backend service + validation FIRST, then route, then UI, then tests.
> Consult `node_modules/next/dist/docs/` before writing any Next 16 code
> (AGENTS.md rule — APIs/conventions differ from training data).

### Phase 8 — Business Model v2 (data + catalog)
**Goal:** Make products rental/custom-aware and fancy-dress-domain-aware.
**Files:** modify `models/Product.js`, `models/Category.js` (add `parent`,
`kind: category|character|occasion` optional), `lib/catalog/products.js`
(expose fulfillment/rental/age/occasion; availability helper), `lib/catalog/query.js`
(new filters), `scripts/seed.js` (Balaji fancy-dress seed: Krishna, Police,
Superhero, Freedom Fighter, Animal, etc., with sale+rental variants),
`models/Product.test.js` extended.
**Tasks:** add schema fields + tests → migrate seed (saleStock from stock) →
extend catalog read layer + filter tests → verify `npm run build`.

### Phase 9 — Rental engine (backend)
**Goal:** Reserve rentals without double-booking; server is source of truth.
**Files:** new `models/RentalReservation.js` + test, `lib/rental/availability.js`
(double-booking formula + test), `lib/rental/pricing.js` (days×qty×price+deposit +
test), `lib/rental/reserve.js` (validate→create + test),
`app/api/rentals/availability/route.js` + test, `app/api/rentals/reserve/route.js`
+ test, `app/api/rentals/route.js` + `app/api/rentals/[id]/route.js`.
**Tasks:** availability pure fn + tests → pricing fn + tests → reserve service
(re-validate inventory/dates, reject if insufficient) + tests → routes + tests.

### Phase 10 — Rental UX (frontend)
**Goal:** Customer can check size, see live availability, pick dates, reserve.
**Files:** extend `app/products/[slug]` (buy/rent toggle, rental price, deposit,
variant rental stock), new `app/products/[slug]/_components/RentalPanel.js`
(date range + availability calendar using `/api/rentals/availability`),
extend `lib/cart/cart.js` (key adds `mode`+dates; `cartKey` v2; rental subtotal),
`components/CartProvider.js`, `app/cart` (split buy/rent lines), `app/checkout`
(rental totals + deposit + pickup/delivery), `app/checkout/success` (rental
confirmation + return date). Tests for RentalPanel availability states, cart
rental math, checkout.
**Tasks:** cart model v2 + tests → PDP rental panel + availability states → cart
rental lines → checkout rental path → confirmation.

### Phase 11 — Custom costume requests
**Goal:** Capture and manage custom-manufacturing requests end-to-end.
**Files:** `models/CustomRequest.js` + test, `lib/custom/request.js` (validate +
create + test), `app/api/custom-requests/route.js` + `[id]` + test,
`app/custom-request/page.js` (form: name/phone/email/character/event/date/qty/
age/size/budget/desc/ref-image/upload/delivery), success state, admin
`app/admin/custom-requests` (board with lifecycle transitions) +
`app/api/admin/custom-requests/route.js` + `[id]`. Tests for validation + admin
transition rules.

### Phase 12 — Wishlist & Reviews
**Goal:** Save costumes; collect moderated reviews (verified-purchase aware).
**Files:** `models/Wishlist.js`+test, `models/Review.js`+test,
`lib/wishlist/*.js`, `lib/reviews/*.js` (validation + moderation),
`app/api/wishlist/*`, `app/api/reviews/*`, `app/api/products/:slug/reviews`,
`app/api/admin/reviews/:id`; UI: wishlist icon on cards + `app/wishlist`,
review section on PDP + `app/account/reviews`. Tests for dedupe, gating, moderation.

### Phase 13 — Offers & Coupons
**Goal:** Backend-validated promos (school specials, rent-more-save-more, bulk).
**Files:** `models/Coupon.js`+test, `lib/coupon/validate.js` (all rules + test),
`app/api/coupons/validate`+`/apply`, cart/checkout apply flow, admin
`app/admin/coupons` + `app/api/admin/coupons`. Tests for each rule
(min order, expiry, usage limit, category scope).

### Phase 14 — Admin extensions
**Goal:** Run the rental + custom + offers business from admin.
**Files:** `app/admin/rentals` (list + lifecycle + `app/admin/rental-calendar`
costume×date grid via `GET /api/admin/rental-calendar`), `app/admin/custom-requests`
(Phase 11), `app/admin/coupons` (Phase 13), `app/admin/reviews` (Phase 12),
dashboard additions (upcoming rentals due, products currently rented, low
rental-stock, pending custom requests), `app/api/admin/stats/route.js` extended.
**Tasks:** rental calendar API + grid → custom board → coupon mgmt → review
moderation → dashboard rollups.

### Phase 15 — Storefront content & discovery (fancy-dress)
**Goal:** Homepage + discovery that scream "fancy dress," not generic clothing.
**Files:** redesign `app/page.js` (hero "Find Your Character. Wear the Magic.",
category shortcuts, "What are you dressing up for?" occasion cards, Trending
Costumes grid, custom CTA, store/WhatsApp CTAs), `app/categories` + occasion
landing pages, enhanced search (`lib/catalog/query.js` + `app/api/search` or
extend products: characters/occasions suggestions), `app/about`, `app/manufacturing`,
`app/store` (map/hours/WhatsApp), `app/faq`, footer + mobile bottom nav
(`Home/Categories/Search/Wishlist/Cart`), WhatsApp contextual buttons. Tests for
search suggestion grouping + discovery routing.

### Phase 16 — Design system & polish
**Goal:** Original Balaji identity + all states, a11y, responsive.
**Files:** `app/globals.css` design tokens (primary/accents/neutral/success/
warning/error, type scale per spec §38), shared components bank
(`components/ui/`: Button, Badge, Card, CategoryCard, Input, Select, DatePicker,
Modal, Drawer, Tabs, Rating, ImageGallery, Toast, Alert, Pagination, Skeleton),
playful `app/not-found.js` ("this costume escaped"), empty/error/loading states
for every new screen, a11y pass (contrast, focus, labels, alt text), 375px
responsive QA. Tests for components + a Playwright pass.

---

## 5. Cross-cutting rules (apply every phase)
- **Backend = source of truth:** revalidate price/inventory/availability/coupon/
  totals server-side; never trust client values (spec §53/§62).
- **DB ↔ UI sync:** every "Available / ₹299/day / Reserved Aug 20–22 / 3 left"
  comes from real data (§63).
- **TDD:** `lib/**` + `models/**` unit tests; components behaviour-tested; coverage
  gate 80% on `lib/**`, `models/**`.
- **Mobile-first:** design at 375px, then tablet, then desktop.
- **RBAC:** `requireAdmin()`/`requireAdminApi()` gate all `/admin/*` + admin routes;
  `staff` role (later) gets restricted perms.
- **Commits:** one phase per session, atomic conventional commits, no
  `Co-Authored-By`.
- **Next 16 docs:** read `node_modules/next/dist/docs/` before any route/metadata
  code (AGENTS.md).

## 6. Open questions for you
1. Confirm decision set §1 (extend Product vs new model; custom = request flow;
   keep buy cart/checkout; replace seed with fancy-dress data).
2. OTP login (spec §45) — build now or defer to a later auth phase?
3. Image/file storage for custom-request reference images + reviews: Cloudinary
   (already a planned dep) or defer uploads and store URLs like admin products?
4. Phase order: do you want rental (8→10) fully done before custom/wishlist/
   reviews, or interleave? I recommend the linear 8→16 above.
