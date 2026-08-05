# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status: greenfield (Phase 0)

Only `clothing-store-specs.md` exists — nothing has been scaffolded yet (no `package.json`,
no `app/`, not a git repo). **`clothing-store-specs.md` is the source of truth** — read it at
the start of every session. It defines the tech stack, Mongoose data models (User, Product,
Order, Category), all customer/admin pages, API routes, env vars, and an ordered 8-phase build
plan. Follow it; don't restate it here.

## What this is

A production e-commerce store for a real clothing business, primary market **India** — so
payments must support UPI, cards, and netbanking (via Razorpay). Not a demo. It is a
**monolithic Next.js app**: frontend and backend live together, Next.js API routes are the only
backend, MongoDB Atlas is accessed via Mongoose, and it deploys to Vercel as serverless functions.

## Stack

Next.js (App Router) + React, **plain JavaScript — not TypeScript** · Tailwind CSS ·
MongoDB Atlas + Mongoose · NextAuth.js (credentials first, Google OAuth later) · Razorpay
(test keys until Phase 8) · Cloudinary (admin image upload) · cart state in React Context or
Zustand, persisted to the DB at checkout.

## Architecture (as it gets built)

- **Folder-by-feature under `app/`** — colocate components with their route
  (`app/products`, `app/cart`, `app/admin`, …), not folder-by-type.
- **Backend = Next.js API route handlers** under `app/api/*` talking to MongoDB via Mongoose.
  There is no separate server.
- **Auth & RBAC**: NextAuth at `/api/auth/*`; the `User.role` field (`customer|admin`) gates
  every `/admin/*` page and admin API route.
- **Payment flow**: `POST /api/payment/create-order` creates a Razorpay order → client pays →
  `POST /api/payment/verify` verifies the signature server-side and updates the `Order`
  (`paymentStatus`, `orderStatus`). Never trust client-reported payment success — always verify
  the signature on the server.
- **Mongoose on serverless**: cache the connection in a module-level global so it is reused
  across invocations, or Vercel will exhaust the Atlas connection pool.

## Commands (once scaffolded in Phase 1)

No commands exist yet. After Phase 1 scaffolds Next.js, expect the standard scripts — confirm
them against the generated `package.json`:

- `npm run dev` — dev server
- `npm run build` then `npm start` — production build and serve
- `npm run lint` — ESLint (Next.js default config)

## Testing

No test tooling is set up, and the spec does not pick one. Choose a stack when scaffolding
(Phase 1); from then on follow the global TDD + 80% coverage standard. Until a runner exists
there is nothing to run — do not claim tests pass.

## Working conventions (from the spec)

- **One phase per session** — build the 8 phases in order; don't combine or jump ahead. Commit
  after each working feature.
- **Mobile-responsive by default**, not a later pass.
- **Don't make schema-breaking changes** to existing collections without flagging it first.
- Stay in the current phase's scope; out-of-scope items (discount codes, wishlist,
  multi-currency, reviews/ratings) come after Phase 8.

## Environment

Secrets live in env vars (spec §7): `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`,
`RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`, `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` /
`CLOUDINARY_API_SECRET`. Use Razorpay **test** keys until Phase 8 (launch prep).
