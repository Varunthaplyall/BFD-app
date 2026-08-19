export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/catalog/products.js";
import { getOccasions } from "@/lib/catalog/categories.js";
import { SITE_NAME } from "@/lib/site.js";
import ProductGrid from "@/components/ProductGrid.js";

export async function generateStaticParams() {
  const occasions = await getOccasions();
  return occasions.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const occasions = await getOccasions();
  const occasion = occasions.find((o) => o.slug === slug);
  if (!occasion) return { title: "Occasion not found" };
  return { title: `${occasion.name} costumes — ${SITE_NAME}`, description: occasion.description };
}

export default async function OccasionPage({ params }) {
  const { slug } = await params;
  const occasions = await getOccasions();
  const occasion = occasions.find((o) => o.slug === slug);
  if (!occasion) notFound();

  const { items, total } = await getProducts({ occasion: slug });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="text-sm text-zinc-500">
        <Link href="/" className="hover:underline">Home</Link> / <span>Occasions</span> / <span>{occasion.name}</span>
      </nav>
      <h1 className="mt-2 text-3xl font-semibold">{occasion.name}</h1>
      {occasion.description && (
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">{occasion.description}</p>
      )}

      {occasion.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={occasion.image}
          alt={occasion.name}
          className="mt-6 aspect-[21/9] w-full rounded-2xl object-cover"
          loading="lazy"
        />
      )}

      {total === 0 ? (
        <p className="py-16 text-center text-zinc-500">
          No costumes listed for this occasion yet —{" "}
          <Link href="/custom-request" className="text-coral hover:underline">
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
