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
      className="rounded-full px-5 py-2.5 text-sm font-medium text-red-600 underline-offset-4 hover:underline dark:text-red-400"

    >
      Sign out
    </button>
  );
}
