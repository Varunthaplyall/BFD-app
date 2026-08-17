// app/not-found.js — custom 404
import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">404</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">We couldn&apos;t find that page.</p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        Back to home
      </Link>
    </div>
  );
}
