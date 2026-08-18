"use client";
import { useRouter, usePathname } from "next/navigation";
import { buildCatalogQuery } from "@/lib/catalog/params.js";
import { facetLabel } from "@/lib/catalog/constants.js";
import Chip from "@/components/ui/Chip.js";

// FacetGroup: renders a title + a row of selectable chips. `selected` is a single
// value (the backend filters are single-value per facet, AND-combined).
function FacetGroup({ title, options, selected, onPick }) {
  if (!options?.length) return null;
  return (
    <div className="mb-6">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const value = typeof opt === "string" ? opt : opt.slug;
          return (
            <Chip
              key={value}
              selected={selected === value}
              onClick={() => onPick(selected === value ? null : value)}
            >
              {facetLabel(value)}
            </Chip>
          );
        })}
      </div>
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
    current.category ||
    current.size ||
    current.color ||
    current.mode ||
    current.occasion ||
    current.characterType ||
    current.gender ||
    current.ageGroup ||
    current.minPrice != null ||
    current.maxPrice != null;

  return (
    <div>
      <FacetGroup
        title="Mode"
        options={facets.modes || []}
        selected={current.mode}
        onPick={(v) => apply({ mode: v })}
      />
      <FacetGroup
        title="Occasion"
        options={facets.categories || []}
        selected={current.category}
        onPick={(v) => apply({ category: v })}
      />
      <FacetGroup
        title="Occasion"
        options={facets.occasions || []}
        selected={current.occasion}
        onPick={(v) => apply({ occasion: v })}
      />
      <FacetGroup
        title="Character"
        options={facets.characterTypes || []}
        selected={current.characterType}
        onPick={(v) => apply({ characterType: v })}
      />
      <FacetGroup
        title="Gender"
        options={facets.genders || []}
        selected={current.gender}
        onPick={(v) => apply({ gender: v })}
      />
      <FacetGroup
        title="Age group"
        options={facets.ageGroups || []}
        selected={current.ageGroup}
        onPick={(v) => apply({ ageGroup: v })}
      />
      <FacetGroup
        title="Size"
        options={facets.sizes || []}
        selected={current.size}
        onPick={(v) => apply({ size: v })}
      />
      <FacetGroup
        title="Color"
        options={facets.colors || []}
        selected={current.color}
        onPick={(v) => apply({ color: v })}
      />
      {hasFilters && (
        <button
          type="button"
          onClick={() =>
            apply({
              category: null, size: null, color: null, mode: null, occasion: null,
              characterType: null, gender: null, ageGroup: null, minPrice: null, maxPrice: null,
            })
          }
          className="text-sm underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
