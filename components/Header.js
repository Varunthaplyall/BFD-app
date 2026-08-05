import Link from "next/link";
import { SITE_NAME } from "../lib/site.js";

export default function Header() {
  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {SITE_NAME}
        </Link>
        <Link href="/products" className="text-sm font-medium hover:underline">
          Shop
        </Link>
      </nav>
    </header>
  );
}
