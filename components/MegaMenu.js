"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

// MegaMenu (design-build plan §4.1): occasion/character-first primary IA built
// from the existing Category.kind tree. Hover (desktop) / tap (mobile) opens a
// panel of links. Categories are passed in as { kind, name, slug } arrays.

function Column({ heading, links }) {
  if (!links?.length) return null;
  return (
    <div className="min-w-[9rem]">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{heading}</p>
      <ul className="space-y-1.5">
        {links.map((l) => (
          <li key={l.slug ?? l.value}>
            <Link href={`/products?${l.qs}`} className="text-sm text-zinc-700 hover:text-brand hover:underline dark:text-zinc-300">
              {l.name ?? l.label}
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

  // MegaMenu is shape-agnostic: accepts either { slug, name } (lib/site.js) or
  // { value, label } (lib/catalog/constants.js). Builds the query string from
  // whichever identifier is present.
  const occasionLinks = occasions.map((o) => ({ ...o, qs: `occasion=${o.slug ?? o.value}` }));
  const characterLinks = characters.map((c) => ({ ...c, qs: `characterType=${c.slug ?? c.value}` }));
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
        Browse
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 grid w-[min(92vw,46rem)] grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-black/10 bg-paper p-5 shadow-xl dark:border-white/15 sm:grid-cols-4">
          <Column heading="Occasion" links={occasionLinks} />
          <Column heading="Character" links={characterLinks} />
          <Column heading="Occasion" links={categoryLinks} />
          <div className="min-w-[9rem]">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">More</p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/products" className="text-sm text-zinc-700 hover:text-brand hover:underline dark:text-zinc-300">All costumes</Link>
              </li>
              <li>
                <Link href={customHref} className="text-sm text-zinc-700 hover:text-brand hover:underline dark:text-zinc-300">Custom-made</Link>
              </li>
              <li>
                <Link href="/products?mode=rental" className="text-sm text-zinc-700 hover:text-brand hover:underline dark:text-zinc-300">Rentals</Link>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
