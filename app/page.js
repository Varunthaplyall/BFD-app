import Link from "next/link";
import { getFeaturedProducts } from "@/lib/catalog/products.js";
import { getCategories } from "@/lib/catalog/categories.js";
import { OCCASIONS, SITE_NAME, SITE_TAGLINE } from "@/lib/site.js";
import ProductGrid from "@/components/ProductGrid.js";

export default async function Home() {
  const [featured, categories] = await Promise.all([getFeaturedProducts(8), getCategories()]);

  return (
    <div>
      <section className="border-b border-black/10 bg-zinc-50 dark:border-white/15 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{SITE_NAME}</h1>
          <p className="mx-auto mt-3 max-w-xl text-zinc-600 dark:text-zinc-400">{SITE_TAGLINE}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/products"
              className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
            >
              Shop the catalog
            </Link>
            <Link
              href="/custom-request"
              className="rounded-full border border-black/20 px-6 py-3 text-sm font-medium dark:border-white/25"
            >
              Request a custom costume
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Featured</h2>
          <Link href="/products" className="text-sm hover:underline">
            View all
          </Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="mb-6 text-xl font-semibold">Shop by occasion</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {OCCASIONS.map((o) => (
            <Link
              key={o.slug}
              href={`/occasion/${o.slug}`}
              className="rounded-lg border border-black/10 p-6 hover:bg-zinc-50 dark:border-white/15 dark:hover:bg-zinc-900"
            >
              <p className="font-semibold">{o.name}</p>
              <p className="mt-1 text-sm text-zinc-500">{o.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="mb-6 text-xl font-semibold">Shop by category</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/products?category=${c.slug}`}
              className="rounded-lg border border-black/10 p-6 text-center text-sm font-medium hover:bg-zinc-50 dark:border-white/15 dark:hover:bg-zinc-900"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
