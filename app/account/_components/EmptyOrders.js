import Link from "next/link";

export default function EmptyOrders() {
  return (
    <div className="rounded-2xl border border-black/10 bg-paper p-6 text-center dark:border-white/15 dark:bg-paper">
      <h1 className="font-display text-xl">No orders yet</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Once you book a costume, your receipts and tracking show up here.
      </p>
      <Link
        href="/products"
        className="mt-4 inline-block rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-90"
      >
        Browse costumes
      </Link>
    </div>
  );
}
