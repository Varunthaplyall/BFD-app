"use client";

import { useState } from "react";
import Drawer from "@/components/ui/Drawer.js";
import FilterSidebar from "./FilterSidebar.js";

// Mobile filter entry point (design-build plan §6.1): a "Filters" button visible
// only on small screens that opens the same FilterSidebar inside a bottom sheet.
// Desktop uses the static sidebar in the page layout.
export default function MobileFilters({ facets, current }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-ink/20 px-4 py-2 text-sm font-medium sm:hidden"
      >
        Filters
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} side="bottom" title="Filters">
        <FilterSidebar facets={facets} current={current} />
      </Drawer>
    </>
  );
}
