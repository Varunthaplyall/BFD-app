"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Rotating friendly tips. Each links somewhere useful so the mascot also nudges
// shopping, not just decoration.
const TIPS = [
  { text: "Need a Janmashtami costume? 🎭", href: "/products" },
  { text: "Rent for the party, return after 🎉", href: "/products?mode=rental" },
  { text: "Can't find your character? We'll make it! ✨", href: "/custom-request" },
  { text: "Come say hi at our store 📍", href: "/store" },
];

const ROTATE_MS = 6000;

export default function MascotBear() {
  const [tip, setTip] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (dismissed || paused) return;
    const id = setInterval(() => setTip((t) => (t + 1) % TIPS.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [dismissed, paused]);

  if (dismissed) return null;

  const current = TIPS[tip];

  return (
    <div className="fixed bottom-4 right-4 z-40 flex items-end gap-2 sm:bottom-6 sm:right-6">
      {/* Speech bubble */}
      <div
        className="mascot-bubble relative max-w-[15rem] rounded-2xl bg-paper px-3 py-2 text-sm text-ink shadow-lg ring-1 ring-ink/10"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-live="polite"
      >
        <Link href={current.href} className="block leading-snug hover:text-coral">
          {current.text}
        </Link>
        {/* little tail pointing to the bear */}
        <span className="absolute -right-1.5 bottom-3 h-3 w-3 rotate-45 rounded-sm bg-paper ring-1 ring-ink/10" aria-hidden />
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Hide mascot"
          className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-xs text-white shadow hover:opacity-80"
        >
          ×
        </button>
      </div>

      {/* Bear — waves its paw and gently bobs */}
      <button
        type="button"
        onClick={() => setTip((t) => (t + 1) % TIPS.length)}
        aria-label="Next tip from Baloo the bear"
        className="mascot-body flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-ink/10 sm:h-20 sm:w-20"
      >
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
          {/* ears */}
          <circle cx="28" cy="26" r="11" fill="#b07a4f" />
          <circle cx="72" cy="26" r="11" fill="#b07a4f" />
          <circle cx="28" cy="26" r="6" fill="#e0b58c" />
          <circle cx="72" cy="26" r="6" fill="#e0b58c" />
          {/* head */}
          <circle cx="50" cy="52" r="30" fill="#c08a5c" />
          {/* muzzle */}
          <ellipse cx="50" cy="62" rx="16" ry="13" fill="#f3ddc4" />
          <circle cx="50" cy="56" r="3.2" fill="#3a2a1c" />
          <path d="M50 59 q0 6 -5 8 M50 59 q0 6 5 8" stroke="#3a2a1c" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* eyes */}
          <circle cx="39" cy="46" r="4" fill="#2a1d12" />
          <circle cx="61" cy="46" r="4" fill="#2a1d12" />
          {/* cheeks */}
          <circle cx="33" cy="58" r="4" fill="#ff9d9d" opacity="0.55" />
          <circle cx="67" cy="58" r="4" fill="#ff9d9d" opacity="0.55" />
          {/* a tiny party hat so it reads as a costume-shop mascot */}
          <path d="M50 6 L40 26 L60 26 Z" fill="#ff6b4a" />
          <circle cx="50" cy="5" r="3.5" fill="#ffd166" />
          {/* left (static) arm */}
          <circle cx="20" cy="62" r="7" fill="#c08a5c" />
          {/* right (waving) arm — rotates around the shoulder */}
          <g className="mascot-paw" style={{ transformBox: "fill-box", transformOrigin: "20% 80%" }}>
            <circle cx="80" cy="58" r="7" fill="#c08a5c" />
          </g>
        </svg>
      </button>
    </div>
  );
}
