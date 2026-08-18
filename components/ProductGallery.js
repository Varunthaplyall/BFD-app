"use client";

import { useState } from "react";
import Image from "next/image";

// ProductGallery (design-build plan §7.1): main image + thumbnail rail. Clicking a
// thumbnail swaps the main view; clicking the main image toggles a simple zoom.
// Falls back gracefully when a product has a single image (rail hidden).
export default function ProductGallery({ images = [], name }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const safe = images.length ? images : ["/placeholders/p1.svg"];

  return (
    <div>
      <button
        type="button"
        onClick={() => setZoom((z) => !z)}
        aria-label={zoom ? "Zoom out" : "Zoom in"}
        className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-900"
      >
        <Image
          src={safe[active]}
          alt={name}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className={`object-cover transition-transform duration-200 ${zoom ? "scale-125" : "scale-100"}`}
        />
      </button>

      {safe.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {safe.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              aria-current={i === active}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border ${
                i === active ? "border-brand" : "border-black/10 dark:border-white/15"
              }`}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
