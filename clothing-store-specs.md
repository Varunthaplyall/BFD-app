# Clothing e-commerce site — project spec

Reference this file at the start of every coding session. Build one phase at a time — don't attempt multiple phases in a single pass.

## 1. Project overview

- Real business selling clothing online (not a demo/portfolio project)
- Full e-commerce: catalog, cart, checkout, payments, admin panel
- Primary market: India — payment methods must include UPI, cards, netbanking

## 2. Tech stack

- **Framework**: Next.js (App Router), React, JavaScript
- **Styling**: Tailwind CSS
- **Database**: MongoDB Atlas + Mongoose
- **Auth**: NextAuth.js (credentials provider; add Google OAuth later if wanted)
- **Payments**: Razorpay
- **Images**: Cloudinary
- **Hosting**: Vercel (app) + MongoDB Atlas (DB)
- **Cart state**: React Context or Zustand (client-side, persisted to DB at checkout)

## 3. Data models (Mongoose schemas)

**User**
`name, email (unique), passwordHash, role (customer|admin), addresses[], createdAt`

**Product**
`name, slug, description, price, compareAtPrice, category, sizes[], colors[], images[], stock (per size/color), isActive, createdAt`

**Order**
`user (ref User), items[] (product ref, qty, size, color, price), shippingAddress, subtotal, shippingFee, total, paymentStatus (pending|paid|failed), razorpayPaymentId, orderStatus (placed|processing|shipped|delivered|cancelled), createdAt`

**Category**
`name, slug, description`

## 4. Customer-facing pages

- `/` — home
- `/products` — catalog with filters (category, size, price range, color via query params)
- `/products/[slug]` — product detail
- `/cart`
- `/checkout`
- `/account`, `/account/orders`
- `/login`, `/signup`

## 5. Admin pages (role-gated, `/admin/*`)

- `/admin/products` — list, create, edit, delete (with Cloudinary image upload)
- `/admin/orders` — list, update status
- `/admin/dashboard` — basic sales stats

## 6. API routes

- `GET/POST /api/products`, `GET/PUT/DELETE /api/products/[id]`
- `POST /api/orders`, `GET /api/orders/[id]`
- `POST /api/payment/create-order` — creates Razorpay order
- `POST /api/payment/verify` — verifies payment signature, updates order
- `/api/auth/*` — NextAuth handlers

## 7. Environment variables

```
MONGODB_URI=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Use Razorpay **test** keys until Phase 8.

## 8. Build phases (in order)

1. **Foundation** — scaffold Next.js + Tailwind, connect MongoDB, define models
2. **Storefront core** — catalog + product detail (mock data first, then real)
3. **Auth** — signup/login, account page, empty order history
4. **Cart & checkout** — add/remove/update cart, checkout form, order created in DB (no payment yet)
5. **Payments** — Razorpay integration in test mode, webhook confirms order
6. **Admin panel** — product CRUD, order management, dashboard
7. **Polish** — SEO (meta tags, sitemap.xml), mobile QA, error/loading states
8. **Launch prep** — switch to live Razorpay keys, add returns/privacy/terms pages, custom domain

## 9. Working conventions

- One phase per session — commit after each working feature
- Colocate components by feature (`/app/products`, `/app/cart`, `/app/admin`)
- Don't make schema-breaking changes to existing collections without flagging it first
- Mobile-responsive by default, not a later pass

## 10. Not yet in scope

Discount codes, wishlist, multi-currency, reviews/ratings — revisit after Phase 8.
