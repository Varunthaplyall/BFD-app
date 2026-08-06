# Phase 3 — Auth Design

**Date:** 2026-08-06
**Status:** Draft (pending user review)
**Branch:** `main` (same working branch as Phase 2; integration into `feat/phase1-foundation` happens at PR time)

## Context

Phase 1 scaffolded Next.js 16 (App Router, plain JS) + Tailwind v4, wired a serverless-safe Mongoose
connection (`lib/db.js`), and defined the `User`/`Product`/`Order`/`Category` models — the `User`
model already carries `name`, `email` (unique, lowercased), `passwordHash` (`select:false`), `role`
(`customer|admin`, default `customer`), and `addresses[]`. Phase 2 built the storefront (catalog,
product detail, home) over a mock data layer.

Phase 3 (spec §8.3) builds **auth**: signup, login, an account page, and an empty order history.

Phase 3 does **not** build cart/checkout (Phase 4), Razorpay (Phase 5), admin (Phase 6), Google OAuth
(spec: "credentials first, Google OAuth later"), or password reset (never specified).

## Decisions (confirmed with user)

| Decision | Choice | Rationale |
|---|---|---|
| Auth library | Auth.js v5 (`next-auth`), Credentials provider | The stack the spec chose; battle-tested sessions/cookies/CSRF. Officially supports Next.js 16's `proxy.js` (`export { auth as proxy }`), which now runs on the Node.js runtime so Mongoose works in the auth wrapper |
| Session strategy | JWT, **no MongoDB adapter** | The adapter expects Auth.js's own collection shapes; our custom `User` model already exists. With credentials + JWT we query `User` ourselves and store `id` + `role` in the token |
| Password hashing | `bcryptjs`, salt rounds 10 | Pure JS — no native build on Vercel serverless; `passwordHash` stays `select:false` |
| Account scope | Profile (name/email) + sign-out + empty order history only | Address book deferred to Phase 4 with checkout |
| Self-signup role | Always `customer`; route never accepts a role from the client | Admins are seeded separately (Phase 6) |
| Auto sign-in after signup | Client signs in after the signup POST succeeds | Signup is our own API route (Auth.js has no registration); keeping the route side-effect-free and auto-login client-side is the least fragile |
| Route protection | `proxy.js` (root) protecting `/account*`, `/login`, `/signup` | Next.js 16 renamed `middleware` → `proxy`; matcher limits the auth check to those paths, not every request |
| Signup endpoint | `POST /api/auth/signup` (Next.js API route) | Consistent with the spec's "API routes are the only backend" |
| Header | Reads `auth()` in the server component: "Login" signed-out, "Account" signed-in | Cart stays deferred to Phase 4 |
| Login rate limiting | In-memory per-IP limiter applied to the auth callback + signup | Best-effort baseline only; serverless instances reset it on cold start. Durable limiting (Redis) is a Phase 8 concern |

## Architecture

New dependencies: `next-auth` (v5) and `bcryptjs`.

```
auth.js                          # NextAuth config (root)
proxy.js                         # Next 16 route protection (root)
lib/auth/
  password.js                    # hashPassword / verifyPassword (bcryptjs, salt 10)
  validation.js                  # PURE validateSignup → { ok, errors } — unit-tested without DB
  signup.js                      # registerUser(): dup-check → hash → create (User model injectable for tests)
app/auth/[...nextauth]/route.js  # Auth.js handler (GET/POST: session, signin, signout)
app/api/auth/signup/route.js     # POST: validate → registerUser → { ok }
app/login/page.js                # client form → signIn("credentials")
app/signup/page.js               # client form → POST /api/auth/signup → auto signIn → /account
app/account/page.js              # server: auth() → name/email + SignOutButton
app/account/orders/page.js       # server: auth() → "No orders yet" empty state
app/account/_components/SignOutButton.js  # client
components/Header.js             # server: auth() → "Login" or "Account"
```

### Auth config (`auth.js`)

The standard Auth.js v5 credentials + JWT pattern:

- `providers: [Credentials({ async authorize(credentials) })]` — validates that `email`/`password`
  are strings, calls `connectToDatabase()`, `User.findOne({ email }).select("+passwordHash")`
  (opts in to the hidden hash), `verifyPassword`, then returns
  `{ id: user._id.toString(), name, email, role }`. Returns `null` for unknown email or bad password
  (no user-enumeration signal).
- `session: { strategy: "jwt" }`.
- `pages: { signIn: "/login" }` so Auth.js's own redirects land on our login page.
- `callbacks.jwt`: on sign-in, copy `user.id` and `user.role` into the token.
- `callbacks.session`: copy `token.id` and `token.role` onto `session.user` — the surface Phase 6
  admin gating and Phase 4 per-user orders read.
- `secret`: read from env (`NEXTAUTH_SECRET`; Auth.js v5 canonicalizes to `AUTH_SECRET` — both are
  set to the same generated value).

### Route protection (`proxy.js`)

```js
export const proxy = auth((req) => {
  const { nextUrl, auth: session } = req;
  const isLoggedIn = !!session?.user;
  // signed-out /account → login with callbackUrl
  if (nextUrl.pathname.startsWith("/account") && !isLoggedIn) { ... redirect /login?callbackUrl=... }
  // signed-in /login or /signup → account
  if ((nextUrl.pathname === "/login" || nextUrl.pathname === "/signup") && isLoggedIn) { ... redirect /account }
});

export const config = { matcher: ["/account/:path*", "/login", "/signup"] };
```

### Signup data flow

1. `app/signup/page.js` (client) validates the form (name, email, password ≥8) and POSTs
   `{ name, email, password }` to `/api/auth/signup`.
2. Route parses + validates the body, then `registerUser()`:
   - duplicate email check (`User.findOne`) → 409
   - `hashPassword` (bcryptjs) → `User.create({ name, email, passwordHash, role: "customer" })`
   - 201 `{ ok: true }`
3. On success the client calls `signIn("credentials", { email, password, redirect: false })` to
   auto-sign-in, then `router.push("/account")`.
4. Any failure surfaces as an inline error; never a raw stack trace.

### Login data flow

`app/login/page.js` (client) → `signIn("credentials", { email, password, redirect: false })`. On
success, redirect to a validated local `callbackUrl` (from `?callbackUrl=`) or `/account`. On
failure, show "Invalid email or password."

### Sign-out

`SignOutButton` (client) calls `signOut({ redirect: false })` from `next-auth/react` then
`router.push("/login")`.

## Error handling

- **Login:** `authorize` returning `null` → inline "Invalid email or password." DB/network failure →
  generic message, logged server-side.
- **Signup:** per-field inline errors (name required, email format, password ≥8 chars); duplicate
  email → 409 "An account with this email already exists."; unexpected server error → generic
  message.
- **Protected pages:** proxy redirects; the account/orders pages additionally guard with a defensive
  `if (!session) redirect("/login")` so they can never render unauthenticated.
- **`callbackUrl`:** validated to be a local path before redirect (never external).

## Security

- bcryptjs salt rounds 10; `passwordHash` remains `select:false` (already in the model); auth code
  opts in with `.select("+passwordHash")`.
- Self-signups are always `role: "customer"`; the route never trusts a client-supplied role.
- `NEXTAUTH_SECRET` / `AUTH_SECRET` generated during implementation
  (`openssl rand -base64 32`) and written to `.env.local` (gitignored) — never committed.
- Minimal in-memory per-IP limiter (e.g. 5 failed auth attempts/min) applied to the auth callback
  and signup route, as a best-effort brute-force baseline (documented serverless caveat).

## Testing (TDD, 80% coverage bar)

- **Unit (Vitest + RTL):**
  - `password.js` — hash→verify roundtrip; wrong password rejected; same password yields different
    hashes (salt).
  - `validation.js` — happy path; each rejection rule (name, email format, password length).
  - `signup.js` — creates a user with mocked `User`/db; duplicate email rejected; stored
    `passwordHash` differs from the raw password.
  - `auth.js` callbacks — `jwt`/`session` copy `id` + `role` (callbacks extracted so they are
    testable without instantiating Auth.js).
  - `Header` — renders "Login" with mocked `auth()` null, "Account" with a session.
  - Login/signup forms (RTL + user-event, `vi.mock("next-auth/react")`) — validation states,
    error display.
  - Account page — renders the signed-in user's info (mocked `auth()`).
- **E2E (Playwright, against the real dev Atlas DB — `MONGODB_URI` is set):**
  - Signup → auto-login → `/account` shows the email → sign out.
  - Wrong-password login shows the error.
  - Signed-out `/account` redirects to `/login`.
  - Signed-in `/login` redirects to `/account`.
  - `/account/orders` shows the empty state.
  - Each run uses a unique email (e.g. timestamp suffix) so test users never collide.

## Build order (atomic commits on `main`)

1. `feat: add password hashing and signup validation helpers` — `lib/auth/*` + unit tests
2. `feat: add Auth.js config with credentials provider and session callbacks` — `auth.js`,
   `app/auth/[...nextauth]/route.js`, env secret
3. `feat: protect account routes via Next.js proxy`
4. `feat: add signup and login pages with auto sign-in`
5. `feat: add account page and empty order history`
6. `feat: show auth state in the header`
7. `test: add end-to-end coverage for auth flows`

## Out of scope (later phases)

Cart/checkout (Phase 4), orders data (Phase 4), Razorpay (Phase 5), admin panel + seeding (Phase 6),
Google OAuth (later), password reset, email verification, durable rate limiting (Phase 8),
address book (Phase 4).
