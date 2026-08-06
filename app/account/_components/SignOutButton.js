"use client";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

export default function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    await signOut({ redirect: false });
    router.push("/login");
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="text-sm text-red-600 underline"
    >
      Sign out
    </button>
  );
}
