"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

// MegaMenu (design-build plan §4.1): occasion/character-first primary IA built
// from the existing Category.kind tree. Hover (desktop) / tap (mobile) opens a
// panel of links. Categories are passed in as { kind, name, slug } arrays.

function Column({ heading, links }) {
  if (!links?.length) return null;
  return (
    <div className="min-w-[10rem]">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{heading}</p>
      <ul className="space-y-1">
        {links.map((l) => (
          <li key={l.slug}>
            <Link href={`/products?${l.qs}`} className="text-sm hover:underline">
              {l.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MegaMenu({ categories = [], occasions = [], characters = [], customHref = "/custom-request" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const occasionLinks = occasions.map((o) => ({ ...o, qs: `occasion=${o.slug}` }));
  const characterLinks = characters.map((c) => ({ ...c, qs: `characterType=${c.slug}` }));
  const categoryLinks = categories
    .filter((c) => c.kind === "category")
    .map((c) => ({ ...c, qs: `category=${c.slug}` }));

  return (
    <div className="relative" ref={ref} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="text-sm font-medium hover:underline"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
      >
        Shop ▾
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 grid grid-cols-2 gap-6 rounded-2xl border border-black/10 bg-paper p-5 shadow-xl dark:border-white/15 sm:grid-cols-4">
          <Column heading="Occasion" links={occasionLinks} />
          <Column heading="Character" links={characterLinks} />
          <Column heading="Category" links={categoryLinks} />
          <div className="min-w-[10rem]">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">More</p>
            <ul className="space-y-1">
              <li>
                <Link href="/products" className="text-sm hover:underline">All costumes</Link>
              </li>
              <li>
                <Link href={customHref} className="text-sm hover:underline">Custom-made</Link>
              </li>
              <li>
                <Link href="/products?mode=rental" className="text-sm hover:underline">Rentals</Link>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
