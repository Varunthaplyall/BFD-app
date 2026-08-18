"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Drawer from "./ui/Drawer.js";

// MobileNav (design-build plan §4.2): a bottom tab bar (Home · Browse · Search ·
// Wishlist · Account/Cart) shown only on small screens, plus a slide-over Browse
// drawer that opens the occasion/character/category tree. Keeps filter state cheap
// because it just links into the existing PLP query params.

const TABS = [
  { href: "/", label: "Home", icon: "🏠", match: (p) => p === "/" },
  { href: "/products", label: "Browse", icon: "🧭", match: (p) => p.startsWith("/products") || p.startsWith("/occasion") },
  { href: "/search", label: "Search", icon: "🔍", match: (p) => p.startsWith("/search") },
  { href: "/wishlist", label: "Saved", icon: "♥", match: (p) => p === "/wishlist" },
  { href: "/account", label: "You", icon: "👤", match: (p) => p.startsWith("/account") },
];

function BrowseDrawer({ categories, occasions, characters, open, onClose }) {
  const col = (heading, links) => (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{heading}</p>
      <ul className="space-y-1">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} onClick={onClose} className="block py-1 text-sm hover:underline">
              {l.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <Drawer open={open} onClose={onClose} side="bottom" title="Browse costumes">
      <div className="grid grid-cols-2 gap-6 pb-6">
        {col("Occasion", occasions.map((o) => ({ name: o.name, href: `/occasion/${o.slug}` })))}
        {col("Character", characters.map((c) => ({ name: c.name, href: `/products?characterType=${c.slug}` })))}
        {col("Occasion", categories.filter((c) => c.kind === "category").map((c) => ({ name: c.name, href: `/products?category=${c.slug}` })))}
        {col("More", [
          { name: "All costumes", href: "/products" },
          { name: "Rentals", href: "/products?mode=rental" },
          { name: "Custom-made", href: "/custom-request" },
        ])}
      </div>
    </Drawer>
  );
}

export default function MobileNav({ categories = [], occasions = [], characters = [] }) {
  const pathname = usePathname();
  const [browseOpen, setBrowseOpen] = useState(false);

  return (
    <>
      <nav
        aria-label="Primary mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-black/10 bg-paper/95 backdrop-blur dark:border-white/15 sm:hidden"
      >
        {TABS.map((t) =>
          t.label === "Browse" ? (
            <button
              key={t.label}
              type="button"
              onClick={() => setBrowseOpen(true)}
              aria-label={t.label}
              className="flex flex-col items-center gap-0.5 py-2 text-xs"
            >
              <span className="text-lg" aria-hidden>{t.icon}</span>
              {t.label}
            </button>
          ) : (
            <Link
              key={t.label}
              href={t.href}
              aria-current={t.match(pathname) ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-xs ${
                t.match(pathname) ? "text-brand" : ""
              }`}
            >
              <span className="text-lg" aria-hidden>{t.icon}</span>
              {t.label}
            </Link>
          )
        )}
      </nav>
      <BrowseDrawer
        categories={categories}
        occasions={occasions}
        characters={characters}
        open={browseOpen}
        onClose={() => setBrowseOpen(false)}
      />
    </>
  );
}
