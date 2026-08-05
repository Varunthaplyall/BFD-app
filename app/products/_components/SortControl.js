"use client";
import { useRouter, usePathname } from "next/navigation";
import { SORT_OPTIONS } from "@/lib/catalog/constants.js";
import { buildCatalogQuery } from "@/lib/catalog/params.js";

export default function SortControl({ current }) {
  const router = useRouter();
  const pathname = usePathname();
  const onChange = (e) => {
    const qs = buildCatalogQuery(current, { sort: e.target.value });
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Sort by</span>
      <select value={current.sort} onChange={onChange} className="rounded border border-black/15 px-2 py-1 dark:border-white/20 dark:bg-zinc-900">
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
