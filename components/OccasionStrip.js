"use client";

import { useState } from "react";
import Link from "next/link";

// Server passes the full occasion list; we cap the visible grid and let the
// user expand when the admin has added many occasions (design-build plan §5.3).
export default function OccasionStrip({ occasions, initial = 8 }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? occasions : occasions.slice(0, initial);

  if (occasions.length === 0) {
    return (
      <p className="text-sm text-zinc-500">No occasions yet — add some in the admin panel.</p>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((o) => (
          <Link
            key={o.slug}
            href={`/occasion/${o.slug}`}
            className="rounded-lg border border-black/10 p-6 transition-colors hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
          >
            <p className="font-semibold">{o.name}</p>
            {o.description && <p className="mt-1 text-sm text-zinc-500">{o.description}</p>}
          </Link>
        ))}
      </div>
      {occasions.length > initial && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-4 text-sm font-medium text-brand hover:underline"
        >
          {expanded ? "Show less" : `Show all ${occasions.length} occasions`}
        </button>
      )}
    </div>
  );
}
