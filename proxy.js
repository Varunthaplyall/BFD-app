import { NextResponse } from "next/server";
import { auth } from "./auth.js";
import { createRateLimiter } from "./lib/auth/rate-limit.js";

// Best-effort brute-force dampener for the credential callback and signup.
// The proxy cannot observe whether a sign-in attempt succeeded, so it counts
// total attempts per IP (20/min) rather than only failed ones.
const authLimiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

// Separate limiter for order placement (5/min per IP).
const orderLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });

// Next.js 16 renamed middleware → proxy. Runs on the Node.js runtime, so the
// Auth.js auth() wrapper (JWT decode, no DB) works here. Only the matcher
// paths hit this; everything else bypasses it.
export const proxy = auth((req) => {
  const { nextUrl, auth: session } = req;
  const isLoggedIn = !!session?.user;
  const isAdmin = session?.user?.role === "admin";

  if (
    nextUrl.pathname === "/api/auth/callback/credentials" ||
    nextUrl.pathname === "/api/auth/signup"
  ) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (!authLimiter(ip)) {
      return NextResponse.json(
        { message: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }
  }

  // Rate-limit order creation
  if (nextUrl.pathname === "/api/orders" && req.method === "POST") {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (!orderLimiter(ip)) {
      return NextResponse.json(
        { message: "Too many order attempts. Please try again later." },
        { status: 429 }
      );
    }
  }

  if (nextUrl.pathname.startsWith("/account") && !isLoggedIn) {
    const loginUrl = new URL("/login", nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname + nextUrl.search);
    return Response.redirect(loginUrl);
  }

  if (nextUrl.pathname.startsWith("/admin") && !isAdmin) {
    const loginUrl = new URL("/login", nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname + nextUrl.search);
    return Response.redirect(loginUrl);
  }

  if ((nextUrl.pathname === "/login" || nextUrl.pathname === "/signup") && isLoggedIn) {
    return Response.redirect(new URL("/account", nextUrl.origin));
  }
});

export const config = {
  matcher: [
    "/admin/:path*",
    "/account/:path*",
    "/login",
    "/signup",
    "/checkout/:path*",
    "/api/auth/callback/credentials",
    "/api/auth/signup",
    "/api/orders",
  ],
};