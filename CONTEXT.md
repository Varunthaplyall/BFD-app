# BFD-app — App at a Glance

Single source of truth for "what is this app" and how it's built. For deeper detail,
see `clothing-store-specs.md` (original spec), `CLAUDE.md`, and
`.hermes/plans/2026-08-17-fancydress-roadmap.md`.

## What it is
**Balaji Fancy Dress** — an Indian costume store that sells every costume three ways:
- **Buy** (sale)
- **Rent** (with per-day price, refundable deposit, live availability calendar)
- **Custom-made** (made-to-order requests)

A monolithic **Next.js 16 (App Router)** storefront with admin panel, deployed to Vercel.
Primary market: India (UPI/cards/netbanking via Razorpay). Plain JavaScript (`.js` + JSX),
**no TypeScript**. Tailwind v4. MongoDB Atlas + Mongoose. Auth.js v5 (credentials).
Cloudinary for images (admin collects URLs).

## Where to look for context
| Need | File |
|------|------|
| Full business spec / models / pages / APIs | `clothing-store-specs.md` |
| Project conventions & architecture | `CLAUDE.md` |
| Fancy-dress pivot + phase roadmap | `.hermes/plans/2026-08-17-fancydress-roadmap.md` |
| Phase list (original 8 + new 8–16) | `references/phases.md` |
| Live brand strings (name, tagline, occasions) | `lib/site.js` |
| Next 16 gotchas / RBAC / testing / pitfalls | `references/*.md`, bfd-app skill |

## Phase status
- **Original Phases 1–7**: done (storefront, auth, cart, payments, admin, polish).
- **New Phases 8–16** (fancy-dress): **all DONE** (business model v2, rental engine+UX,
  custom requests, wishlist/reviews, coupons, admin extensions, content pages, design system).
- **Original Phase 8 (Launch prep)**: PENDING — live Razorpay keys, returns/privacy/terms
  pages, custom domain, storefront polish from the original plan. This is the only open
  build work unless a NEW roadmap is started.
- Verify green: `npm run test` (404 tests), `npm run lint`, `npm run build`.

## Architecture key points
- **Folder-by-feature** under `app/` (`app/products`, `app/admin`, ...). Admin gated by
  `User.role === "admin"`.
- **Backend = Next.js route handlers** under `app/api/*` talking to Mongo via Mongoose.
- **Auth/RBAC**: Auth.js in `auth.js`; `lib/auth/session-callbacks.js` copies `id` + `role`
  into the JWT. Helpers `requireAdmin()` / `requireAdminApi()`.
- **Data layer**: `lib/admin/*` wraps Mongoose with pure `validate*Input` + CRUD. Don't put
  Mongoose in routes. Catalog read helpers in `lib/catalog/*` (products, variants, query,
  params, constants).
- **Payments**: `POST /api/payment/create-order` → client pays (Razorpay) →
  `POST /api/payment/verify` verifies signature server-side. Never trust client success.
- **Backend is source of truth**: revalidate price/inventory/availability/coupon totals
  server-side.

## Data model (post fancy-dress, additive only)
- `Product`: `fulfillment {sale, rental}` (NOT duplicated per mode), `rentalPricePerDay`,
  `securityDeposit`, `customAvailable`, `characterType`, `occasion[]`, `gender`,
  `ageGroup[]`, `material`, `includedItems[]`, `tags[]`, `badges[]`. Each variant has two
  stock pools: `stock` (buy) + `rentalStock` (rental).
- `Category`: `kind` in `category|character|occasion` + `parent` ref.
- `User`, `Order`, `Review`, `Wishlist`, `Coupon`, `CustomRequest`, `Rental`.

## Conventions (repo law — follow strictly)
- Plain JS, no TS. Tailwind utilities only. Mobile-responsive by default.
- **Conventional Commits**, atomic; **NO `Co-Authored-By` trailer**.
- **TDD**: failing test → run → implement → pass → commit. Coverage gate 80% on
  `lib/**` and `models/**` only; `components/**` + `app/**` behavior-tested, not gated.
- Mock only what you don't own (next-auth, next/navigation, Mongoose, lib/db, fetch, crypto).
- **No schema-breaking changes without flagging** — prefer additive fields (e.g. added
  `rentalStock` alongside `stock`, never renamed).
- Next 16 specifics: route protection via `proxy.js` (not `middleware.js`); `params` and
  `searchParams` are Promises (must `await`); strict `react-hooks/set-state-in-effect` lint
  rule — inline fetch chains in effects, never a named `load()` helper.
- **Dev port 3100** (3000 is taken by another local service).

## UI/UX state (as of 2026-08-18)
Phase 16 shipped a design system (`components/ui/Button|Card|Badge.js`, brand tokens
`--brand: #6d28d9` in `app/globals.css`) but it is **barely applied** — pages still inline
raw `bg-black` / `rounded-full px-6 py-3`. Known gaps: brand font overridden by Arial,
filters not fully exposed (rent/occasion/gender/age hidden), no mobile nav, no toasts,
PDP shows one image only. A systematic improvement plan lives at
`.hermes/plans/2026-08-18-uiux-improvement-plan.md`.
