"use client";
import { useRouter, usePathname } from "next/navigation";
import { buildCatalogQuery } from "@/lib/catalog/params.js";

function FacetGroup({ title, options, selected, onPick }) {
  return (
    <div className="mb-6">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const value = typeof opt === "string" ? opt : opt.slug;
          const label = typeof opt === "string" ? opt : opt.name;
          const active = selected === value;
          return (
            <li key={value}>
              <button
                type="button"
                onClick={() => onPick(active ? null : value)}
                className={`rounded border px-3 py-1 text-sm ${
                  active ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-black/15 dark:border-white/20"
                }`}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function FilterSidebar({ facets, current }) {
  const router = useRouter();
  const pathname = usePathname();
  const apply = (updates) => {
    const qs = buildCatalogQuery(current, updates);
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };
  const hasFilters =
    current.category || current.size || current.color || current.minPrice != null || current.maxPrice != null;
  return (
    <aside className="w-full sm:w-56 sm:shrink-0">
      <FacetGroup
        title="Category"
        options={facets.categories}
        selected={current.category}
        onPick={(v) => apply({ category: v })}
      />
      <FacetGroup
        title="Size"
        options={facets.sizes}
        selected={current.size}
        onPick={(v) => apply({ size: v })}
      />
      <FacetGroup
        title="Color"
        options={facets.colors}
        selected={current.color}
        onPick={(v) => apply({ color: v })}
      />
      {hasFilters && (
        <button
          type="button"
          onClick={() => apply({ category: null, size: null, color: null, minPrice: null, maxPrice: null })}
          className="text-sm underline"
        >
          Clear filters
        </button>
      )}
    </aside>
  );
}
