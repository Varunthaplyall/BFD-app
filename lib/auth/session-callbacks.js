// Split out of auth.js so the JWT/session shape is unit-testable without
// instantiating Auth.js. Keeps id + role in the session for per-user orders
// (Phase 4) and admin gating (Phase 6).
export const sessionCallbacks = {
  async jwt({ token, user }) {
    if (user) {
      token.id = user.id;
      token.role = user.role;
    }
    return token;
  },
  async session({ session, token }) {
    if (token.id) session.user.id = token.id;
    if (token.role) session.user.role = token.role;
    return session;
  },
};

export async function getSessionUserId() {
  const { auth } = await import("@/auth.js");
  const session = await auth();
  return session?.user?.id ?? null;
}

// Returns the session if the user is an admin, otherwise null. Used to gate
// every /admin/* page server component and admin API route.
export async function requireAdmin() {
  const { auth } = await import("@/auth.js");
  const session = await auth();
  if (session?.user?.role === "admin") return session;
  return null;
}

// For API route handlers: returns { user } when admin, or a Response to return.
export async function requireAdminApi() {
  const session = await requireAdmin();
  if (!session) {
    return { user: null, response: Response.json({ message: "Forbidden" }, { status: 403 }) };
  }
  return { user: session.user, response: null };
}
