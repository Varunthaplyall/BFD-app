export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog/products.js";
import { getCategories } from "@/lib/catalog/categories.js";
import { formatINR } from "@/lib/format.js";
import ProductGallery from "@/components/ProductGallery.js";
import WishlistButton from "./_components/WishlistButton.js";
import ModeTabs from "./_components/ModeTabs.js";
import ReviewsSection from "./_components/ReviewsSection.js";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description || product.name,
    openGraph: {
      type: "website",
      title: product.name,
      description: product.description || product.name,
      images: product.images?.length ? [product.images[0]] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const categories = await getCategories();
  const included = product.includedItems || [];

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2">
      <ProductGallery images={product.images} name={product.name} />

      <div>
        {product.occasion?.length > 0 && (
          <div className="mb-1 flex flex-wrap gap-2">
            {product.occasion.map((slug) => {
              const o = categories.find((c) => c.kind === "occasion" && c.slug === slug);
              return (
                <Link
                  key={slug}
                  href={`/occasion/${slug}`}
                  className="text-sm text-zinc-500 hover:underline"
                >
                  {o?.name ?? slug}
                </Link>
              );
            })}
          </div>
        )}
        <h1 className="mt-1 font-display text-3xl">{product.name}</h1>
        <div className="mt-2 flex items-center gap-3">
          {product.fulfillment?.sale && (
            <span className="text-xl font-semibold">{formatINR(product.price)}</span>
          )}
          {product.fulfillment?.rental && (
            <span className="font-mono text-stage-green">{formatINR(product.rentalPricePerDay)}/day</span>
          )}
        </div>
        <p className="mt-4 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{product.description}</p>

        <div className="mt-4">
          <WishlistButton
            productId={String(product.id)}
            name={product.name}
            slug={product.slug}
            image={product.images?.[0]}
            price={product.price}
          />
        </div>

        <div className="mt-6">
          <ModeTabs product={product} />
        </div>

        {/* What's included — unmissable (design plan §7.3) */}
        {included.length > 0 && (
          <div className="mt-8">
            <h2 className="font-display text-lg">What&apos;s included</h2>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              {included.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <ReviewsSection productId={String(product.id)} />
      </div>
    </div>
  );
}
