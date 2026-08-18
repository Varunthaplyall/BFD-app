"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";

function initials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

// Account menu (design-build plan §4.3): replaces the raw username text in the
// header with an initials avatar that opens a compact dropdown. Admin access
// lives here too, surfaced as "Store dashboard" rather than a bare "Admin" link.
export default function AccountMenu({ user }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const isAdmin = user?.role === "admin";

  const itemClass =
    "block rounded-lg px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground"
      >
        {initials(user.name)}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-black/10 bg-paper p-2 shadow-xl dark:border-white/15">
          <div className="border-b border-black/10 px-3 py-2 dark:border-white/10">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
          </div>
          <div className="py-1">
            <Link href="/account" onClick={() => setOpen(false)} className={itemClass}>
              My account
            </Link>
            <Link href="/account/orders" onClick={() => setOpen(false)} className={itemClass}>
              My orders
            </Link>
            {isAdmin && (
              <Link href="/admin" onClick={() => setOpen(false)} className={itemClass}>
                Control center
              </Link>
            )}
          </div>
          <div className="border-t border-black/10 pt-1 dark:border-white/10">
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-black/5 dark:hover:bg-white/5"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
