import Link from "next/link";
import { buildCatalogQuery } from "@/lib/catalog/params.js";

export default function Pagination({ current, totalPages }) {
  if (totalPages <= 1) return null;
  const hrefFor = (page) => {
    const qs = buildCatalogQuery(current, { page });
    return qs ? `/products?${qs}` : "/products";
  };
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <nav className="mt-8 flex justify-center gap-2" aria-label="Pagination">
      {pages.map((page) => (
        <Link
          key={page}
          href={hrefFor(page)}
          aria-current={page === current.page ? "page" : undefined}
          className={`rounded border px-3 py-1 text-sm ${
            page === current.page ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-black/15 dark:border-white/20"
          }`}
        >
          {page}
        </Link>
      ))}
    </nav>
  );
}
