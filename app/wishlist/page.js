"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

// Wishlist page (design-build plan §4.2 / §10). Reads the user's saved items from
// the existing /api/wishlist endpoint. Server is source of truth; this is a pure
// client view. Empty state is written in-voice per the copy guidance (§13).
export default function WishlistPage() {
  const router = useRouter();
  const [items, setItems] = useState(null);

  useEffect(() => {
    fetch("/api/wishlist")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]));
  }, []);

  if (items === null) {
    return <p className="mx-auto max-w-6xl px-4 py-16 text-zinc-500">Loading…</p>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl">Your saved costumes</h1>
        <p className="mx-auto mt-3 max-w-md text-zinc-500">
          Nothing saved yet — start with an occasion. Tap the heart on any costume to
          keep it here for later.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-90"
        >
          Browse costumes
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-2xl">Your saved costumes</h1>
      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((it) => (
          <li key={it.productId} className="overflow-hidden rounded-2xl border border-black/10 bg-paper dark:border-white/15">
            <Link href={`/products/${it.slug}`} className="block">
              <div className="relative aspect-[4/5] bg-zinc-100 dark:bg-zinc-900">
                {it.image && (
                  <Image src={it.image} alt={it.name} fill sizes="25vw" className="object-cover" />
                )}
              </div>
              <div className="p-3">
                <p className="text-sm font-medium">{it.name}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
