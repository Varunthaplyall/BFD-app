"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// SearchBox (design-build plan §4.3): sticky-on-scroll search with autosuggest
// against product name / characterType / occasion. Suggestions come from a lightweight
// client-side list passed in (the catalog facets) to avoid a dedicated endpoint;
// selecting a suggestion navigates to /search?q=... (or a filtered PLP).
export default function SearchBox({ suggestions = [], placeholder = "Search costumes, characters…" }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [show, setShow] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setShow(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const matches = q.trim()
    ? suggestions.filter((s) => s.label.toLowerCase().includes(q.toLowerCase())).slice(0, 6)
    : [];

  const go = (term) => {
    setShow(false);
    setQ(term);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <div className="relative w-full" ref={ref}>
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setShow(true);
        }}
        onFocus={() => setShow(true)}
        onKeyDown={(e) => e.key === "Enter" && q.trim() && go(q.trim())}
        placeholder={placeholder}
        aria-label="Search costumes"
        className="w-full rounded-full border border-black/15 bg-white px-4 py-2 text-sm dark:border-white/20 dark:bg-zinc-900"
      />
      {show && matches.length > 0 && (
        <ul className="absolute z-40 mt-1 w-full overflow-hidden rounded-xl border border-black/10 bg-paper shadow-lg dark:border-white/15">
          {matches.map((m) => (
            <li key={m.label}>
              <button
                type="button"
                onClick={() => go(m.label)}
                className="block w-full px-4 py-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10"
              >
                {m.label}
                {m.kind && <span className="ml-2 text-xs text-zinc-500">{m.kind}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
