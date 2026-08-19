import Link from "next/link";
import { SITE_NAME } from "../lib/site.js";

const COLS = [
  {
    title: "Shop",
    links: [
      { href: "/products", label: "All costumes" },
      { href: "/products?mode=rental", label: "Rentals" },
      { href: "/products?characterType=superhero", label: "Superheroes" },
      { href: "/custom-request", label: "Custom costume" },
    ],
  },
  {
    title: "Occasions",
    links: [
      { href: "/occasion/birthday", label: "Birthday Parties" },
      { href: "/occasion/diwali", label: "Diwali" },
      { href: "/occasion/halloween", label: "Halloween" },
      { href: "/occasion/navratri", label: "Navratri & Garba" },
      { href: "/occasion/school-function", label: "School Functions" },
      { href: "/occasion/themed-party", label: "Themed Parties" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/store", label: "Store & contact" },
      { href: "/faq", label: "Rental info" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-ink/10 bg-paper">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-xl text-ink">{SITE_NAME}</p>
          <p className="mt-2 max-w-xs text-sm text-ink/60">
            Rent or buy costumes for every celebration — made to order in India.
          </p>
        </div>
        {COLS.map((col) => (
          <div key={col.title}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink/50">{col.title}</p>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} className="text-sm text-ink/80 hover:text-coral hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-ink/10 py-5 text-center text-sm text-ink/50">
        <p>&copy; {new Date().getFullYear()} {SITE_NAME}. Made with care in India.</p>
      </div>
    </footer>
  );
}
