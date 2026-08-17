import Link from "next/link";

export const metadata = { title: "About — Balaji Fancy Dress" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold">About Balaji Fancy Dress</h1>
      <div className="mt-4 space-y-4 text-zinc-700 dark:text-zinc-300">
        <p>
          Balaji Fancy Dress is a costume house for India&apos;s celebrations — from Navratri garba
          and Diwali to school functions, birthdays and themed parties. We rent and sell costumes
          and craft bespoke outfits to order.
        </p>
        <p>
          Whether you need a single Krishna set for a school function or a wardrobe of matching
          costumes for a troupe, we help you show up as the character you have in mind.
        </p>
      </div>
      <div className="mt-8 flex gap-3">
        <Link href="/products" className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black">
          Browse costumes
        </Link>
        <Link href="/custom-request" className="rounded-full border border-black/20 px-6 py-3 text-sm font-medium dark:border-white/25">
          Request a custom costume
        </Link>
      </div>
    </div>
  );
}
