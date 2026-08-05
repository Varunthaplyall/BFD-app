# Phase 1 — Foundation Design

**Date:** 2026-08-05
**Status:** Approved
**Branch:** `feat/phase1-foundation`

## Context

`clothing-store-specs.md` defines an 8-phase build for a production clothing e-commerce
store targeting the India market. Phase 1 (Foundation) is: scaffold Next.js + Tailwind,
connect MongoDB, define the Mongoose models. The repo is greenfield — only the spec,
`CLAUDE.md`, and harness config exist; nothing is scaffolded and it was not a git repo.

Phase 1 intentionally does **not** build any storefront features. It establishes the
skeleton, data layer, and tooling that Phases 2–8 build on.

## Decisions (confirmed with user)

| Decision | Choice | Rationale |
|---|---|---|
| Scaffold approach | `create-next-app@latest` with explicit flags (Approach A) | Canonical Next16/Tailwind4/ESLint9 config by construction; generator does `git init` |
| Test tooling | Set up now: Vitest + React Testing Library + Playwright, 80% coverage bar | User's global TDD/80% standard; scaffolding is the time to add config |
| MongoDB wiring | `.env.example` (committed) + `.env.local` (gitignored) with placeholders; user pastes Atlas URI later | No Atlas URI available in-session; connection code is written and verified once URI lands |
| Product stock | `variants[]` array — stock per size+color combo; `sizes[]`/`colors[]` auto-derived on save | Spec says "stock (per size/color)"; flat stock cannot express per-variant counts |
| Package manager | npm | Matches CLAUDE.md; `create-next-app --use-npm` |
| Next.js version | Latest stable (16.3.0) | New greenfield project starts on current release |

## Tech stack (Phase 1)

- Next.js 16 (App Router) + React, **plain JavaScript** (no TypeScript)
- Tailwind CSS (v4, via create-next-app)
- ESLint 9 flat config (create-next-app; `next lint` no longer exists in Next16)
- MongoDB Atlas + Mongoose 8
- Vitest + React Testing Library + Playwright

## Project structure

Scaffold with `npx create-next-app@latest . --js --tailwind --eslint --app
--import-alias "@/*" --use-npm`, then prune the demo `page.js` to a minimal home. Files
live at root (no `src/`), matching the spec's folder-by-feature convention.

```
BFD-app/
├── app/
│   ├── globals.css          # Tailwind v4 (@import "tailwindcss")
│   ├── layout.js            # root layout + metadata
│   └── page.js              # pruned to minimal home
├── models/                  # Mongoose schemas (cross-cutting)
│   ├── User.js
│   ├── Product.js
│   ├── Order.js
│   └── Category.js
├── lib/
│   └── db.js                # cached MongoDB connection (serverless-safe)
├── e2e/                     # Playwright tests
│   └── home.spec.js
├── .env.example             # committed, 8 vars from spec §7
├── .env.local               # gitignored, placeholders — user fills later
├── vitest.config.mjs
├── playwright.config.js
├── eslint.config.mjs        # from create-next-app
└── package.json
```

Unit tests colocate next to their units: `models/User.test.js`, `lib/db.test.js`.

## MongoDB connection (`lib/db.js`)

Canonical Vercel pattern — a module-level cached global so the connection survives and is
reused across serverless invocations (otherwise Vercel exhausts the Atlas pool):

- `const cached = global.mongoose ?? (global.mongoose = { conn: null, promise: null })`
- `promise = cached.promise ?? mongoose.connect(MONGODB_URI, { bufferCommands: false })`
- Throw a clear error if `MONGODB_URI` is missing
- `bufferCommands: false` → fail fast instead of queueing operations on a dead connection

## Mongoose models

All four schemas:
- `{ timestamps: true }` → `createdAt` (from spec) plus `updatedAt`
- Exported via `mongoose.models.X || mongoose.model('X', schema)` — required because Next
  dev HMR re-imports modules and would otherwise throw `OverwriteModelError`

### User
`name` (required) · `email` (required, unique, lowercase, basic email match) ·
`passwordHash` (required, `select: false` so it never returns by default) ·
`role` (enum `customer|admin`, default `customer`) · `addresses[]` (embedded:
`line1, line2, city, state, pincode, phone, isDefault`)

### Product
`name` (required) · `slug` (required, unique, lowercase) · `description` ·
`price` (Number, required, min 0, INR rupees) · `compareAtPrice` (Number, optional) ·
`category` (ObjectId ref Category) · `variants[]` (`{ size, color, stock }`, stock min 0) ·
`sizes[]`/`colors[]` — **auto-derived from `variants` via a `pre('validate')` hook** so
filtering stays queryable and the two never drift · `images[]` (String — Cloudinary URLs,
Phase 6 upload) · `isActive` (Boolean, default `true`)

### Order
`user` (ObjectId ref User, required) · `items[]` (subdocs: `product` ref, `qty`, `size`,
`color`, `price` — price snapshotted at purchase) · `shippingAddress` (embedded) ·
`subtotal` / `shippingFee` / `total` (Number) · `paymentStatus` (enum
`pending|paid|failed`, default `pending`) · `razorpayPaymentId` (String) · `orderStatus`
(enum `placed|processing|shipped|delivered|cancelled`, default `placed`)

### Category
`name` (required) · `slug` (required, unique) · `description`

Prices are stored as INR rupees (Number); conversion to paise happens at Razorpay time
(Phase 5), not in the schema.

## Environment

- `.env.example` (committed): all 8 vars from spec §7 with comments — `MONGODB_URI`,
  `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
  `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `.env.local` (gitignored by create-next-app's default `.gitignore`): same keys,
  placeholder values; user pastes the real Atlas URI later
- Next.js auto-loads `.env.local`; no loader needed for the app runtime

## Testing (set up now)

Dev dependencies:
- Vitest: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@vitest/coverage-v8`
- React Testing Library: `@testing-library/react`, `@testing-library/jest-dom`,
  `@testing-library/user-event`
- Playwright: `@playwright/test`

Config:
- `vitest.config.mjs` — react plugin, `jsdom` environment, setup file
  (`@testing-library/jest-dom`), coverage thresholds at 80% (statements/branches/
  functions/lines)
- `playwright.config.js` — chromium project, baseURL `http://localhost:3000`

Scripts (added to `package.json`):
- `test` → `vitest run`
- `test:watch` → `vitest`
- `test:coverage` → `vitest run --coverage`
- `test:e2e` → `playwright test`
- `test:e2e:install` → `playwright install chromium`

Phase 1 test targets:
- **Models** (`models/*.test.js`): schema shape — required fields, enums, unique indexes,
  default values, variant auto-derivation — validated without a live DB
- **DB util** (`lib/db.test.js`): throws when `MONGODB_URI` missing; cache object shape
- **E2E** (`e2e/home.spec.js`): home page responds 200 and renders

## Git / commits

One atomic commit per working feature (conventional commits), on `feat/phase1-foundation`:
1. `docs: add Phase1 foundation design` (this doc — committed before scaffolding)
2. `chore: scaffold Next.js app` (create-next-app output + pruned home)
3. `feat: add MongoDB connection and Mongoose models`
4. `test: set up Vitest and Playwright with initial tests`

`create-next-app` writes `.gitignore` (ignores `.env*`, `node_modules`, `.next`).

## Out of scope (later phases)

Storefront pages, mock catalog data (Phase 2), auth (Phase 3), cart/checkout (Phase 4),
Razorpay (Phase 5), admin panel (Phase 6), SEO/polish (Phase 7), launch prep (Phase 8).
