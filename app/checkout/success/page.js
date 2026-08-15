import Link from "next/link";
import { SITE_NAME } from "@/lib/site.js";

export default function CheckoutSuccess() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center">
      <h1 className="text-3xl font-semibold">Order placed!</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Thank you for your order. We&apos;ll email you the confirmation and shipping details.
      </p>
      <Link
        href="/account"
        className="mt-6 inline-block rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        View your orders
      </Link>
      <p className="mt-4 text-sm text-zinc-500">
        Or <Link href="/products" className="underline">continue shopping</Link>
      </p>
    </div>
  );
}