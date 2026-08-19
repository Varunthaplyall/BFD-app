import Link from "next/link";
import Image from "next/image";
import { formatINR } from "@/lib/format.js";
import { isProductOutOfStock } from "@/lib/catalog/variants.js";

// ProductCard as "The Costume Pass" (design-build plan §1, §6.2): a photo half and
// a details half separated by a dashed tear-line. Shows dual buy/rent pricing when
// both modes are available — the single most important piece of card copy.
export default function ProductCard({ product }) {
  const outOfStock = isProductOutOfStock(product);
  const canRent = product.fulfillment?.rental;
  const canBuy = product.fulfillment?.sale;
  const badges = product.badges || [];

  return (
    <Link href={`/products/${product.slug}`} className="group block pass pass-peel">
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-2xl bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-200 group-hover:scale-105"
        />
        {badges.length > 0 && (
          <span className="absolute left-2 top-2 rounded bg-ink/80 px-2 py-1 text-xs font-medium text-white">
            {badges[0]}
          </span>
        )}
        {outOfStock && (
          <span className="absolute right-2 top-2 rounded bg-white/90 px-2 py-1 text-xs font-medium text-ink">
            Out of stock
          </span>
        )}
        {/* Subtle hover affordance — quick "view product" cue, no extra JS */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-ink/70 py-2 text-center text-xs font-medium text-white opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          View product →
        </span>
      </div>

      {/* Tear-line */}
      <div className="pass-tear text-ink/40" aria-hidden />

      <div className="p-3">
        <h3 className="text-sm font-medium leading-tight">{product.name}</h3>

        {/* Dual pricing — buy and/or rent */}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          {canBuy && (
            <span className="font-semibold">{formatINR(product.price)}</span>
          )}
          {canBuy && product.compareAtPrice && (
            <span className="text-sm text-zinc-500 line-through">{formatINR(product.compareAtPrice)}</span>
          )}
          {canRent && (
            <span className="font-mono text-stage-green">
              {formatINR(product.rentalPricePerDay)}/day
            </span>
          )}
          {canBuy && canRent && (
            <span className="text-xs text-zinc-400">buy · rent</span>
          )}
        </div>
      </div>
    </Link>
  );
}
