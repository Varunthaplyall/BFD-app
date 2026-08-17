# Phase 6 — Admin Panel Implementation Plan

**Goal:** A working admin area for store operators — product CRUD, category
management, order management (status lifecycle), and a dashboard — gated so
only `User.role === "admin"` can reach it. No schema-breaking changes: the
existing `Product`, `Category`, `Order`, `User` models are reused as-is.

## Scope (this phase)
- **Dashboard** (`/admin`): counts (products, active/inactive, out-of-stock,
  low-stock), order counts, and paid-revenue rollup.
- **Products** (`/admin/products`): list with inline active toggle + delete,
  create (`/admin/products/new`) and edit (`/admin/products/[id]`) via a shared
  form (name, slug, description, price, compare-at, category, dynamic
  size/color/stock variants, image URLs, active flag).
- **Categories** (`/admin/categories`): create/edit/delete. Deleting a category
  that still has products is rejected (referential guard).
- **Orders** (`/admin/orders`): list all orders with customer + items snapshot,
  advance `orderStatus` through its allowed lifecycle. Payment status is owned
  by the payment flow and is never mutated here.
- **Auth/RBAC**: `requireAdmin()`/`requireAdminApi()` in
  `lib/auth/session-callbacks.js` (reuses the session `role` already set in the
  JWT callback). `proxy.js` redirects non-admins away from `/admin/*`; admin
  pages also guard server-side. Header shows an "Admin" link only to admins.
- **Bootstrap**: `scripts/seed-admin.js` (`npm run seed-admin`) promotes an
  existing user or creates a new admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
  Signup only creates `customer` accounts, so the first admin is made this way.

## Out of scope (later phases / already noted)
- Cloudinary signed uploads: model already stores `images` as URL array, so the
  admin collects image **URLs** (paste any hosting link). Wiring the Cloudinary
  SDK uploader is deferred until creds exist — no behaviour gap for CRUD.
- Discount codes, wishlist, reviews, multi-currency (post-Phase 8).

## Conventions (kept from prior phases)
- Plain JS (`.js`), `@/*` alias, Tailwind v4, Mongoose, Auth.js v5.
- TDD: lib + route handlers carry unit tests; coverage gate 80% on `lib/**`,
  `models/**`. Components tested for behaviour, not coverage-gated.
- Conventional commits, atomic; no `Co-Authored-By` trailer.
- Mobile-responsive by default.
