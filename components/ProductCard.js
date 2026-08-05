import Link from "next/link";
import Image from "next/image";
import { formatINR } from "../lib/format.js";
import { isProductOutOfStock } from "../lib/catalog/variants.js";

export default function ProductCard({ product }) {
  const outOfStock = isProductOutOfStock(product);
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform group-hover:scale-105"
        />
        {outOfStock && (
          <span className="absolute left-2 top-2 rounded bg-black/80 px-2 py-1 text-xs font-medium text-white">
            Out of stock
          </span>
        )}
      </div>
      <div className="mt-2">
        <h3 className="text-sm font-medium">{product.name}</h3>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm font-semibold">{formatINR(product.price)}</span>
          {product.compareAtPrice && (
            <span className="text-sm text-zinc-500 line-through">{formatINR(product.compareAtPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
