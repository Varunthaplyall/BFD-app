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
