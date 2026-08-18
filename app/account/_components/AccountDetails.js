import Link from "next/link";
import SignOutButton from "./SignOutButton.js";

function initials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default function AccountDetails({ user }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
      <h1 className="font-display text-3xl">My account</h1>

      <div className="rounded-3xl border border-black/10 bg-paper p-8 shadow-xl dark:border-white/15 sm:p-10">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand text-2xl font-semibold text-brand-foreground">
            {initials(user.name)}
          </div>
          <div>
            <p className="text-lg font-semibold">{user.name}</p>
            <p className="text-sm text-zinc-500">{user.email}</p>
          </div>
        </div>

        <dl className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-black/10 bg-black/5 dark:border-white/10 dark:bg-white/5 sm:grid-cols-2">
          <div className="bg-paper p-4 dark:bg-transparent">
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">Name</dt>
            <dd className="mt-1 text-sm">{user.name}</dd>
          </div>
          <div className="bg-paper p-4 dark:bg-transparent">
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">Email</dt>
            <dd className="mt-1 text-sm">{user.email}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/account/orders"
            className="inline-flex items-center justify-center rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium transition-colors hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/5"
          >
            View my orders
          </Link>
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
