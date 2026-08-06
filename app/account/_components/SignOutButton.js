"use client";
import { signOut } from "next-auth/react";

// Full-page navigation after sign-out: a client-side push would reuse the
// cached root layout (header), which still shows "Account". A page load
// re-renders the server components with the cleared cookie.
export default function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="text-sm text-red-600 underline"
    >
      Sign out
    </button>
  );
}
