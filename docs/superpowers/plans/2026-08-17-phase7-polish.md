# Phase 7 — Polish Implementation Plan

**Goal:** Production-readiness polish on top of the shipped storefront + admin:
SEO surfaces, loading/error states, and a mobile QA pass. No new features or
schema changes.

## Scope (this phase)
- **SEO**
  - Root `layout.js` metadata: `metadataBase`, title template, Open Graph,
    Twitter card, robots.
  - `app/sitemap.js`: home, `/products`, category pages, and every active
    product (from the catalog data layer). Excludes admin/account/cart/checkout.
  - `app/robots.js`: allow `/`, disallow `/admin`, `/account`, `/cart`,
    `/checkout`, `/api`; references the sitemap.
  - `SITE_URL` env (default `http://localhost:3000`) drives canonical/sitemap
    URLs; set to the real domain in Phase 8.
  - Product detail `generateMetadata` gains Open Graph (title, description,
    first image).
- **Loading / error states**
  - `app/loading.js` global skeleton; `app/admin/products/loading.js` table
    skeleton.
  - `app/error.js` global error boundary with a "Try again" reset.
  - `app/not-found.js` custom 404.

## Mobile QA (manual / Playwright where present)
- Verify header nav, product grid (2-col on mobile), product detail, checkout
  form, cart, and admin tables reflow and remain usable at 375px width.

## Out of scope
- Returns/privacy/terms pages and custom domain — Phase 8 (launch prep).
- Live Razorpay keys — Phase 8.
