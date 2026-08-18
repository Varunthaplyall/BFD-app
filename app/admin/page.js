import Link from "next/link";

const BOARDS = [
  { href: "/admin/products", label: "Products", desc: "Catalog & inventory" },
  { href: "/admin/orders", label: "Orders", desc: "Customer purchases" },
  { href: "/admin/rentals", label: "Rentals", desc: "Reservation calendar" },
  { href: "/admin/custom-requests", label: "Custom requests", desc: "Bespoke costume pipeline" },
  { href: "/admin/reviews", label: "Reviews", desc: "Moderate customer reviews" },
  { href: "/admin/coupons", label: "Coupons", desc: "Offers & discounts" },
  { href: "/admin/categories", label: "Occasions (types)", desc: "Clothing types — Jackets, Jeans…" },
  { href: "/admin/occasions", label: "Occasions (festivals)", desc: "Festivals & events — group products" },
];

export const metadata = {
  title: "Admin · Balaji Fancy Dress",
};

export default function AdminDashboard() {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Admin</h1>
        <Link href="/" className="text-sm font-medium text-zinc-500 hover:underline">
          View store
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BOARDS.map((b) => (
          <Link
            key={b.href}
            href={b.href}
            className="rounded-lg border border-black/10 p-4 transition hover:border-black/40 dark:border-white/15 dark:hover:border-white/40"
          >
            <p className="font-semibold">{b.label}</p>
            <p className="text-sm text-zinc-500">{b.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
