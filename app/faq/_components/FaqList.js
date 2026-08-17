"use client";

import { useState } from "react";

// Accessible FAQ accordion (Phase 15). Questions are buttons that expand the
// matching answer; only one open at a time keeps the page tidy.

export default function FaqList({ items }) {
  const [open, setOpen] = useState(null);

  return (
    <div className="divide-y divide-black/10 dark:divide-white/15">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center justify-between py-4 text-left font-medium"
            >
              {item.q}
              <span aria-hidden className="ml-4 text-zinc-400">{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen && <p className="pb-4 text-sm text-zinc-600 dark:text-zinc-400">{item.a}</p>}
          </div>
        );
      })}
    </div>
  );
}
