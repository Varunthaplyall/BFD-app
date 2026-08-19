export const dynamic = "force-dynamic";

import Link from "next/link";
import { searchProducts } from "@/lib/catalog/products.js";
import ProductGrid from "@/components/ProductGrid.js";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }) {
  const { q } = await searchParams;
  const term = typeof q === "string" ? q : "";
  const results = term ? await searchProducts(term) : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-2xl">Search</h1>
      {!term ? (
        <p className="mt-3 text-zinc-500">Type a costume, character, or occasion to begin.</p>
      ) : results.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-black/10 bg-paper p-8 text-center dark:border-white/15">
          <p className="font-display text-xl">No matches for “{term}”</p>
          <p className="mt-2 text-sm text-zinc-500">
            Try a broader term, or{" "}
            <Link href="/custom-request" className="text-brand hover:underline">
              tell us what you need made
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm text-zinc-500">
            {results.length} result{results.length === 1 ? "" : "s"} for “{term}”
          </p>
          <div className="mt-6">
            <ProductGrid products={results} />
          </div>
        </>
      )}
    </div>
  );
}
