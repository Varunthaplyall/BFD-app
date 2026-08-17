import Link from "next/link";
import { SITE_NAME } from "../lib/site.js";
import CartLink from "./CartLink.js";

export default function Header({ session = null }) {
  const user = session?.user ?? null;

  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {SITE_NAME}
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/products" className="text-sm font-medium hover:underline">
            Shop
          </Link>
          <Link href="/occasion/navratri" className="text-sm font-medium hover:underline">
            Occasions
          </Link>
          <Link href="/about" className="text-sm font-medium hover:underline">
            About
          </Link>
          <Link href="/faq" className="text-sm font-medium hover:underline">
            FAQ
          </Link>
          <Link href="/store" className="text-sm font-medium hover:underline">
            Store
          </Link>
          <CartLink />
          {user?.role === "admin" && (
            <Link href="/admin" className="text-sm font-medium hover:underline">
              Admin
            </Link>
          )}
          {user ? (
            <Link href="/account" className="text-sm font-medium hover:underline">
              Account
            </Link>
          ) : (
            <Link href="/login" className="text-sm font-medium hover:underline">
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
