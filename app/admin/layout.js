// app/admin/layout.js
// Gate: only admins reach any /admin/* page. Non-admins are redirected to
// login (the proxy.js also enforces this on the matcher, but the page-level
// guard is the authoritative server check for rendered routes).
import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session-callbacks.js";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/orders", label: "Orders" },
];

export default async function AdminLayout({ children }) {
  const session = await requireAdmin();
  if (!session) redirect("/login");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center gap-4 border-b border-black/10 pb-4 dark:border-white/15">
        <span className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Admin</span>
        <nav className="flex flex-wrap gap-4">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm font-medium hover:underline">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/" className="ml-auto text-sm font-medium text-zinc-500 hover:underline">
          View store
        </Link>
      </div>
      {children}
    </div>
  );
}
