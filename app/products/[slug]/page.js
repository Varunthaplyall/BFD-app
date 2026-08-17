import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog/products.js";
import { getCategories } from "@/lib/catalog/categories.js";
import { formatINR } from "@/lib/format.js";
import VariantSelector from "./_components/VariantSelector.js";
import WishlistButton from "./_components/WishlistButton.js";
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
  const category = categories.find((c) => c.slug === product.category);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
          priority
        />
      </div>
      <div>
        {category && (
          <Link href={`/products?category=${category.slug}`} className="text-sm text-zinc-500 hover:underline">
            {category.name}
          </Link>
        )}
        <h1 className="mt-1 text-2xl font-semibold">{product.name}</h1>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-xl font-semibold">{formatINR(product.price)}</span>
          {product.compareAtPrice && (
            <span className="text-zinc-500 line-through">{formatINR(product.compareAtPrice)}</span>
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
        <VariantSelector product={product} />
        <ReviewsSection productId={String(product.id)} />
      </div>
    </div>
  );
}
