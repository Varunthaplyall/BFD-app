"use client";

import { useState } from "react";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site.js";
import CartLink from "./CartLink.js";
import SearchBox from "./SearchBox.js";
import Drawer from "./ui/Drawer.js";
import AccountMenu from "./AccountMenu.js";

// Sub-nav for the "Categories" / "Occasions" dropdowns (lightweight, no mega
// menu dependency). Built from the passed occasion list so it stays DB-backed.
function ShopDropdown({ occasions, onClose }) {
  return (
    <div className="absolute left-0 top-full z-40 mt-2 grid w-56 grid-cols-1 gap-y-1 rounded-2xl border border-ink/10 bg-paper p-3 shadow-xl">
      <Link href="/products" onClick={onClose} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-ink/5">All costumes</Link>
      <Link href="/products?mode=rental" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-ink/5">Rentals</Link>
      <Link href="/products?characterType=superhero" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-ink/5">Superheroes</Link>
      <Link href="/products?characterType=mythological" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-ink/5">Mythology</Link>
      <Link href="/products?characterType=profession" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-ink/5">Professions</Link>
      <Link href="/products?characterType=animal" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-ink/5">Animals</Link>
    </div>
  );
}

function OccasionDropdown({ occasions, onClose }) {
  // Stable ordering + defensive key: some seed rows can share a slug or lack
  // one entirely, which makes React's key-unique warning fire. Prefer the slug,
  // fall back to index so rendering never breaks.
  const rows = [...occasions].sort((a, b) => String(a?.slug || "").localeCompare(String(b?.slug || "")));
  return (
    <div className="absolute left-0 top-full z-40 mt-2 grid w-64 grid-cols-1 gap-y-1 rounded-2xl border border-ink/10 bg-paper p-3 shadow-xl">
      {rows.map((o, i) => (
        <Link
          key={o.slug || `occasion-${i}`}
          href={`/occasion/${o.slug}`}
          onClick={onClose}
          className="rounded-lg px-3 py-2 text-sm hover:bg-ink/5"
        >
          {o.name}
        </Link>
      ))}
    </div>
  );
}

export default function Header({ session = null, occasions = [], searchSuggestions = [] }) {
  const user = session?.user ?? null;
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropShop, setDropShop] = useState(false);
  const [dropOcc, setDropOcc] = useState(false);

  const plainLinks = [
    { href: "/about", label: "About" },
    { href: "/store", label: "Store" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-background/95 backdrop-blur">
      {/* Announcement bar */}
      <div className="bg-ink text-center text-xs text-white/90">
        <p className="mx-auto max-w-6xl px-4 py-1.5 text-xs text-white/90">
          🎭 Rent • Buy • Custom-made costumes &nbsp;|&nbsp; 📍 91, Gali No. 2, Karhera Colony, Mohan Nagar, Sahibabad, Ghaziabad 201007
        </p>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-display tracking-tight text-ink">
          {SITE_NAME}
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          <div className="relative" onMouseLeave={() => setDropShop(false)}>
            <button
              type="button"
              onMouseEnter={() => setDropShop(true)}
              className="rounded-full px-3 py-2 text-sm font-medium text-ink hover:bg-ink/5"
            >
              Shop
            </button>
            {dropShop && <ShopDropdown occasions={occasions} onClose={() => setDropShop(false)} />}
          </div>
          <div className="relative" onMouseLeave={() => setDropOcc(false)}>
            <button
              type="button"
              onMouseEnter={() => setDropOcc(true)}
              className="rounded-full px-3 py-2 text-sm font-medium text-ink hover:bg-ink/5"
            >
              Occasions
            </button>
            {dropOcc && <OccasionDropdown occasions={occasions} onClose={() => setDropOcc(false)} />}
          </div>
          {plainLinks.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3 py-2 text-sm font-medium text-ink hover:bg-ink/5">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden w-48 lg:block">
            <SearchBox suggestions={searchSuggestions} />
          </div>
          <CartLink />
          <a
            href="/store"
            className="hidden rounded-full border border-coral/40 px-3 py-2 text-sm font-semibold text-ink transition hover:bg-coral/5 sm:inline-block"
          >
            Contact
          </a>
          {user ? (
            <AccountMenu user={user} />
          ) : (
            <Link href="/login" className="text-sm font-medium hover:underline">Login</Link>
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
            <Link href="/products" onClick={() => setMenuOpen(false)} className="text-sm font-medium hover:underline">Shop all</Link>
            {occasions.slice(0, 6).map((o, i) => (
              <Link
                key={o.slug || `occasion-${i}`}
                href={`/occasion/${o.slug}`}
                onClick={() => setMenuOpen(false)}
                className="text-sm text-ink/70 hover:underline"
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
                My account
              </Link>
            ) : (
              <Link href="/login" onClick={() => setMenuOpen(false)} className="text-sm font-medium hover:underline">
                Login
              </Link>
            )}
            {user?.role === "admin" && (
              <Link href="/admin" onClick={() => setMenuOpen(false)} className="text-sm font-medium hover:underline">
                Control center
              </Link>
            )}
          </nav>
        </div>
      </Drawer>
    </header>
  );
}
