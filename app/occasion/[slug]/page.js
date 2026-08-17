import Link from "next/link";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/catalog/products.js";
import { getOccasion, OCCASIONS } from "@/lib/site.js";
import ProductGrid from "@/components/ProductGrid.js";

export function generateStaticParams() {
  return OCCASIONS.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const occasion = getOccasion(slug);
  if (!occasion) return { title: "Occasion not found" };
  return { title: `${occasion.name} costumes — ${SITE_NAME}`, description: occasion.blurb };
}

import { SITE_NAME } from "@/lib/site.js";

export default async function OccasionPage({ params }) {
  const { slug } = await params;
  const occasion = getOccasion(slug);
  if (!occasion) notFound();

  const { items, total } = await getProducts({ occasion: slug });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="text-sm text-zinc-500">
        <Link href="/" className="hover:underline">Home</Link> / <span>Occasions</span> / <span>{occasion.name}</span>
      </nav>
      <h1 className="mt-2 text-3xl font-semibold">{occasion.name}</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">{occasion.blurb}</p>

      {total === 0 ? (
        <p className="py-16 text-center text-zinc-500">
          No costumes listed for this occasion yet —{" "}
          <Link href="/custom-request" className="text-indigo-600 hover:underline dark:text-indigo-400">
            request a custom one?
          </Link>
        </p>
      ) : (
        <div className="mt-6">
          <ProductGrid products={items} />
        </div>
      )}
    </div>
  );
}
