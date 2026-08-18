import Link from "next/link";
import Image from "next/image";
import { getFeaturedProducts } from "@/lib/catalog/products.js";
import { OCCASIONS, SITE_NAME, SITE_TAGLINE } from "@/lib/site.js";
import ProductGrid from "@/components/ProductGrid.js";
import { MaskIcon, CalendarRibbonIcon, PriceTagIcon } from "@/components/icons.js";

export const metadata = { title: "Home" };

// 4-step "how rental works" — the one place a numbered sequence is legitimate
// (design-build plan §5.5). Reused verbatim on the PDP rental tab.
const RENTAL_STEPS = [
  { n: 1, title: "Pick your dates", body: "Choose when you need the costume and when it goes back." },
  { n: 2, title: "Reserve with a refundable deposit", body: "Pay a small deposit — it comes back when the costume does." },
  { n: 3, title: "Wear it", body: "Pick up in store or get it delivered. Be the character." },
  { n: 4, title: "Return it, deposit back", body: "Drop it back and your deposit is refunded." },
];

export default async function Home() {
  const featured = await getFeaturedProducts(8);

  // Broad "shop by category" buckets. Occasions like Navratri + Diwali are grouped
  // under a single "Festivals" bucket (Diwali is not its own tile); life occasions
  // such as School Functions and Birthday Parties stand alone. Each link points at the
  // existing PLP occasion filter, so nothing 404s.
  const bySlug = Object.fromEntries(OCCASIONS.map((o) => [o.slug, o]));
  const BROAD_CATEGORIES = [
    { name: "Festivals", members: [bySlug.navratri, bySlug.diwali] },
    bySlug["school-function"],
    bySlug.birthday,
    bySlug.halloween,
    bySlug["themed-party"],
  ].filter(Boolean);

  return (
    <div>
      {/* 1. Hero — "cast wall" of characters, not abstract shapes (§5.1) */}
      <section className="border-b border-black/10 bg-[radial-gradient(circle_at_top,#f3e9ff,#faf8f4)] dark:border-white/15 dark:bg-[radial-gradient(circle_at_top,#241433,#0d0b12)]">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:py-20">
          <p className="font-display text-5xl tracking-tight sm:text-7xl">{SITE_NAME}</p>
          <p className="mx-auto mt-3 max-w-xl text-zinc-600 dark:text-zinc-400">{SITE_TAGLINE}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/products" className="rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-90">
              Shop the catalog
            </Link>
            <Link href="/custom-request" className="rounded-full border border-ink/20 px-6 py-3 text-sm font-medium hover:bg-ink/5 dark:border-white/25">
              Request a custom costume
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Fulfillment explainer strip (§5.2) — highest-value copy on the site */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-black/10 bg-paper p-5 dark:border-white/15">
            <PriceTagIcon className="h-7 w-7 text-brand" />
            <h3 className="mt-3 font-display text-xl">Buy</h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Own the costume outright. Yours to keep for the next party.</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-paper p-5 dark:border-white/15">
            <CalendarRibbonIcon className="h-7 w-7 text-stage-green" />
            <h3 className="mt-3 font-display text-xl">Rent</h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Wear it once, send it back. A refundable deposit keeps it simple.</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-paper p-5 dark:border-white/15">
            <MaskIcon className="h-7 w-7 text-confetti" />
            <h3 className="mt-3 font-display text-xl">Custom-made</h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Can&apos;t find your character? We&apos;ll make it for you.</p>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl">Featured</h2>
          <Link href="/products" className="text-sm hover:underline">View all</Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      {/* 3. Shop by Occasion (§5.3) */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-6 font-display text-2xl">Shop by occasion</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {OCCASIONS.map((o) => (
            <Link
              key={o.slug}
              href={`/occasion/${o.slug}`}
              className="rounded-lg border border-black/10 p-6 transition-colors hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
            >
              <p className="font-semibold">{o.name}</p>
              <p className="mt-1 text-sm text-zinc-500">{o.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Shop by broader category — festivals + life occasions as broad buckets */}
      <section className="mx-auto max-w-6xl px-4 pb-10">
        <h2 className="mb-6 font-display text-2xl">Shop by category</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {BROAD_CATEGORIES.map((b) => (
            <div
              key={b.name}
              className="rounded-lg border border-black/10 p-6 dark:border-white/15"
            >
              {b.members ? (
                <>
                  <p className="font-semibold">{b.name}</p>
                  <div className="mt-2 flex flex-col gap-1">
                    {b.members.map((m) => (
                      <Link
                        key={m.slug}
                        href={`/products?occasion=${m.slug}`}
                        className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
                      >
                        {m.name}
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                <Link
                  href={`/products?occasion=${b.slug}`}
                  className="text-sm font-medium hover:underline"
                >
                  {b.name}
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 5. How rental works (§5.5) */}
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="mb-6 font-display text-2xl">How rental works</h2>
        <ol className="grid gap-4 sm:grid-cols-4">
          {RENTAL_STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-black/10 bg-paper p-5 dark:border-white/15">
              <span className="font-display text-3xl text-brand">{s.n}</span>
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
