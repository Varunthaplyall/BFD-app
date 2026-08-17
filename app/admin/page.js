import Link from "next/link";

const BOARDS = [
  { href: "/admin/products", label: "Products", desc: "Catalog & inventory" },
  { href: "/admin/orders", label: "Orders", desc: "Customer purchases" },
  { href: "/admin/rentals", label: "Rentals", desc: "Reservation calendar" },
  { href: "/admin/custom-requests", label: "Custom requests", desc: "Bespoke costume pipeline" },
  { href: "/admin/reviews", label: "Reviews", desc: "Moderate customer reviews" },
  { href: "/admin/coupons", label: "Coupons", desc: "Offers & discounts" },
];

export const metadata = {
  title: "Admin · Balaji Fancy Dress",
};

export default function AdminDashboard() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Admin</h1>
      <div className="grid gap-4 sm:grid-cols-2">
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
