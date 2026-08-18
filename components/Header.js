"use client";

import { useState } from "react";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site.js";
import CartLink from "./CartLink.js";
import MegaMenu from "./MegaMenu.js";
import SearchBox from "./SearchBox.js";
import Drawer from "./ui/Drawer.js";

export default function Header({ session = null, categories = [], occasions = [], characters = [], searchSuggestions = [] }) {
  const user = session?.user ?? null;
  const [menuOpen, setMenuOpen] = useState(false);

  const plainLinks = [
    { href: "/products", label: "Shop all" },
    { href: "/about", label: "About" },
    { href: "/faq", label: "FAQ" },
    { href: "/store", label: "Store" },
  ];

  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-display tracking-tight">
          {SITE_NAME}
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-5 md:flex">
          <MegaMenu categories={categories} occasions={occasions} characters={characters} />
          {plainLinks.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-medium hover:underline">
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden w-48 lg:block">
            <SearchBox suggestions={searchSuggestions} />
          </div>
          <CartLink />
          {user?.role === "admin" && (
            <Link href="/admin" className="hidden text-sm font-medium hover:underline md:inline">
              Admin
            </Link>
          )}
          {user ? (
            <Link href="/account" className="text-sm font-medium hover:underline">
              {user.name?.split(" ")[0] || "Account"}
            </Link>
          ) : (
            <Link href="/login" className="text-sm font-medium hover:underline">
              Login
            </Link>
          )}
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="text-xl md:hidden"
          >
            ☰
          </button>
        </div>
      </div>

      {/* Mobile slide-over nav */}
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu">
        <div className="space-y-4 pb-6">
          <SearchBox suggestions={searchSuggestions} />
          <nav className="flex flex-col gap-2">
            <Link href="/products" onClick={() => setMenuOpen(false)} className="text-sm font-medium hover:underline">
              Shop all
            </Link>
            {occasions.slice(0, 4).map((o) => (
              <Link
                key={o.slug}
                href={`/occasion/${o.slug}`}
                onClick={() => setMenuOpen(false)}
                className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
              >
                {o.name}
              </Link>
            ))}
            {plainLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium hover:underline"
              >
                {l.label}
              </Link>
            ))}
            {user ? (
              <Link href="/account" onClick={() => setMenuOpen(false)} className="text-sm font-medium hover:underline">
                Account
              </Link>
            ) : (
              <Link href="/login" onClick={() => setMenuOpen(false)} className="text-sm font-medium hover:underline">
                Login
              </Link>
            )}
            {user?.role === "admin" && (
              <Link href="/admin" onClick={() => setMenuOpen(false)} className="text-sm font-medium hover:underline">
                Admin
              </Link>
            )}
          </nav>
        </div>
      </Drawer>
    </header>
  );
}
