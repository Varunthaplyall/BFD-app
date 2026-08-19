export const dynamic = "force-dynamic";

import Link from "next/link";
import Image from "next/image";
import { getFeaturedProducts } from "@/lib/catalog/products.js";
import { getOccasions } from "@/lib/catalog/categories.js";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site.js";
import ProductGrid from "@/components/ProductGrid.js";
import OccasionStrip from "@/components/OccasionStrip.js";
import MascotBear from "@/components/MascotBear.js";
import { MaskIcon, CalendarRibbonIcon, PriceTagIcon } from "@/components/icons.js";

export const metadata = { title: "Home" };

// Utility: a product links to a real costume photo only if its first image is
// not a placeholder/junk upload. Junk rows (clothing leftovers, the "Demo"
// product with /uploads/*.png) are hidden from the storefront until they are
// removed from the catalogue.
function hasRealImage(p) {
  const img = p.images?.[0];
  return Boolean(img) && !img.includes("/placeholders/") && !img.startsWith("/uploads/");
}

// Hero collage — a tidy "wall of happy costumes" so the first impression says
// "this is a costume shop". Every tile shares ONE aspect ratio (portrait) and
// the grid is a clean rectangle (no col-span width mismatch, no jagged edge).
// A colourful mat behind the grid adds the cheerful warmth the photos lack.
const HERO_PIECES = [
  { src: "/images/little-krishna-costume.png", alt: "Little Krishna costume", cls: "row-span-2", ring: true, badge: "Janmashtami fav ♥" },
  { src: "/images/spider-man-costume.png", alt: "Spider-Man superhero costume", cls: "" },
  { src: "/images/princess-gown.png", alt: "Princess gown costume", cls: "" },
  { src: "/images/radha-costume.png", alt: "Radha traditional costume", cls: "col-start-1 row-start-3" },
  { src: "/images/maharaja-costume.png", alt: "Maharaja royal costume", cls: "col-start-2 row-start-3" },
];

const RENTAL_STEPS = [
  { n: "01", title: "Pick your costume", body: "Choose the character you want." },
  { n: "02", title: "Pick your dates", body: "Tell us when you need it." },
  { n: "03", title: "Wear it", body: "Pick up in store or get it delivered." },
  { n: "04", title: "Return it", body: "Return the costume and get your deposit back." },
];

const WHY = [
  { icon: "🎭", title: "Huge variety", body: "Costumes for kids and adults." },
  { icon: "✂️", title: "Custom-made", body: "We create costumes to your requirements." },
  { icon: "🏪", title: "Local store", body: "Visit us and see the costumes in person." },
  { icon: "🔄", title: "Easy rentals", body: "Simple rental process with a refundable deposit." },
  { icon: "🇮🇳", title: "Made to order in India", body: "Costumes made with care." },
];

// Small playful hero decorations — subtle, non-interactive.
function HeroDecorations() {
  return (
    <>
      <svg className="hero-deco left-2 top-4 h-7 w-7 text-coral sm:left-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z" />
      </svg>
      <svg className="hero-deco right-3 top-10 hidden h-6 w-6 text-sky sm:block" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z" />
      </svg>
      <span className="hero-deco left-1/4 bottom-3 h-2.5 w-2.5 rounded-full bg-pink/70" aria-hidden />
      <span className="hero-deco right-1/4 top-3 h-2.5 w-2.5 rounded-full bg-sunshine" aria-hidden />
      <span className="hero-deco right-10 bottom-6 h-3 w-3 rounded-full bg-mint/80" aria-hidden />
      <span className="hero-deco left-10 top-1/3 h-2 w-2 rounded-full bg-coral/80" aria-hidden />
    </>
  );
}

export default async function Home() {
  const allFeatured = await getFeaturedProducts(20);
  const featured = allFeatured.filter(hasRealImage).slice(0, 8);
  const occasions = (await getOccasions()).filter((o) => o.image);

  return (
    <div className="overflow-x-clip">
      {/* 1. Visual hero — two-column, image-led */}
      <section className="hero-gradient relative overflow-hidden">
        <HeroDecorations />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:py-16 lg:grid-cols-2">
          <div className="relative z-10 text-center lg:text-left">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-coral/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-coral">
              🎉 Rent · Buy · Custom-made
            </span>
            <h1 className="font-display text-4xl leading-tight text-ink sm:text-5xl lg:text-6xl">
              Costumes for every big moment.
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base text-ink/80 sm:text-lg lg:mx-0">
              From school functions to birthdays, festivals and parties. Rent, buy, or get a costume made just for you.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href="/products" className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90">
                Shop costumes
              </Link>
              <Link href="/custom-request" className="rounded-full border-2 border-coral bg-white px-6 py-3 text-sm font-semibold text-coral transition hover:bg-coral hover:text-white">
                Custom costume
              </Link>
            </div>
          </div>

          {/* Right: cheerful costume "wall" — clean bento grid, one aspect ratio */}
          <div className="relative z-10">
            {/* Colourful mat — injects warmth the photos lack. Compact landscape
                aspect (4:3) keeps the hero from getting too tall while the
                absolutely positioned <Image fill> tiles stay consistently cropped. */}
            <div className="relative aspect-[4/3] rounded-[2rem] bg-gradient-to-br from-sunshine/40 via-coral/20 to-sky/30 p-2 shadow-xl sm:p-3">
              <div className="grid h-full grid-cols-2 grid-rows-3 gap-2">
                {HERO_PIECES.map((p) => (
                  <div
                    key={p.src}
                    className={`group relative overflow-hidden rounded-2xl border border-white/70 bg-white shadow-sm ${p.cls}`}
                  >
                    <div className="absolute inset-0">
                      <Image src={p.src} alt={p.alt} fill sizes="(max-width:1024px) 50vw, 25vw" className="object-cover transition duration-300 group-hover:scale-105" />
                    </div>
                    {p.ring && (
                      <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-coral/70" aria-hidden />
                    )}
                    {p.badge && (
                      <span className="absolute left-2 top-2 rounded-full bg-coral px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                        {p.badge}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. What are you looking for? — Buy / Rent / Custom */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-center font-display text-2xl text-ink sm:text-3xl">What are you looking for?</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Link href="/products" className="group rounded-2xl border bg-paper p-6 card-accent-coral transition hover:-translate-y-0.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-coral/10">
              <PriceTagIcon className="h-6 w-6 text-coral" />
            </span>
            <h3 className="mt-4 font-display text-xl text-ink">Buy</h3>
            <p className="mt-1 text-sm text-ink/70">Take it home and keep it.</p>
          </Link>
          <Link href="/products?mode=rental" className="group rounded-2xl border bg-paper p-6 card-accent-sky transition hover:-translate-y-0.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sky/10">
              <CalendarRibbonIcon className="h-6 w-6 text-sky" />
            </span>
            <h3 className="mt-4 font-display text-xl text-ink">Rent</h3>
            <p className="mt-1 text-sm text-ink/70">Wear it for the occasion and return it.</p>
          </Link>
          <Link href="/custom-request" className="group rounded-2xl border bg-paper p-6 card-accent-sunshine transition hover:-translate-y-0.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-pink/10">
              <MaskIcon className="h-6 w-6 text-pink" />
            </span>
            <h3 className="mt-4 font-display text-xl text-ink">Custom-made</h3>
            <p className="mt-1 text-sm text-ink/70">Can&apos;t find it? We&apos;ll make it.</p>
          </Link>
        </div>
      </section>

      {/* 4. Featured costumes */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-2xl text-ink sm:text-3xl">Featured</h2>
          <Link href="/products" className="text-sm font-medium text-coral hover:underline">View all</Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      {/* 5. Shop by occasion */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-6 font-display text-2xl text-ink sm:text-3xl">Find a costume for every occasion</h2>
        <OccasionStrip occasions={occasions} />
      </section>

      {/* 6. Custom-made CTA */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="relative overflow-hidden rounded-3xl bg-ink text-white">
          <div className="grid gap-6 p-8 sm:p-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl">Dream costume? We&apos;ll make it.</h2>
              <p className="mt-3 max-w-md text-white/80">
                Can&apos;t find the character, size or design you&apos;re looking for? Tell us what you need. We can create custom
                costumes for school functions, stage shows, events and special occasions.
              </p>
              <Link
                href="/custom-request"
                className="mt-6 inline-block rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Request a custom costume
              </Link>
            </div>
            <div className="relative hidden aspect-[4/3] overflow-hidden rounded-2xl lg:block">
              <Image src="/images/radha-costume.png" alt="A beautifully made custom costume" fill sizes="(max-width:1024px) 40vw, 30vw" className="object-cover" />
            </div>
          </div>
          <svg className="hero-deco right-4 top-4 h-8 w-8 text-sunshine/70" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z" />
          </svg>
        </div>
      </section>

      {/* 7. Renting is easy */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-6 font-display text-2xl text-ink sm:text-3xl">Renting is easy</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RENTAL_STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-ink/10 bg-paper p-5">
              <span className="font-display text-3xl text-coral">{s.n}</span>
              <h3 className="mt-2 font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm text-ink/70">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 8. Why choose Balaji */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-6 font-display text-2xl text-ink sm:text-3xl">Why choose Balaji Fancy Dress?</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="rounded-2xl border border-ink/10 bg-paper p-5">
              <div className="text-2xl" aria-hidden>{w.icon}</div>
              <h3 className="mt-2 font-semibold text-ink">{w.title}</h3>
              <p className="mt-1 text-sm text-ink/70">{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Visit store CTA — local-business identity */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="rounded-3xl border border-ink/10 bg-paper p-8 text-center sm:p-12">
          <h2 className="font-display text-2xl text-ink sm:text-3xl">Prefer to visit us?</h2>
          <p className="mx-auto mt-3 max-w-lg text-ink/70">
            Come see the costumes in person or talk to us about what you need.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {/* Use the real store map link; the address lives on the /store page. */}
            <a
              href="https://maps.app.goo.gl/Nr8tTZjvYfJAQxs28"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Get directions
            </a>
            <a
              href="/store"
              className="rounded-full border border-coral/50 bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:bg-coral/5"
            >
              Store &amp; contact
            </a>
          </div>
        </div>
      </section>

      {/* Friendly waving mascot — fixed bottom-right, ignores page flow */}
      <MascotBear />
    </div>
  );
}
