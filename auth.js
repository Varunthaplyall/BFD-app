import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { connectToDatabase } from "./lib/db.js";
import User from "./models/User.js";
import { verifyPassword } from "./lib/auth/password.js";
import { sessionCallbacks } from "./lib/auth/session-callbacks.js";

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Infer the host from the incoming request instead of relying solely on
  // NEXTAUTH_URL. Prevents authjs CSRF/callback host mismatches when the app is
  // served from a different origin/port than NEXTAUTH_URL (e.g. localhost:3001
  // with NEXTAUTH_URL set to :3000), which otherwise causes "MissingCSRF".
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const { email, password } = credentials ?? {};
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }
        await connectToDatabase();
        const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
          "+passwordHash"
        );
        if (!user) return null;
        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) return null;
        return { id: String(user._id), name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: sessionCallbacks,
});
