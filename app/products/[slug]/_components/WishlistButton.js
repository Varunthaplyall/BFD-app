"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ToastProvider.js";

// Heart toggle on a product. Reads the user's wishlist on mount, toggles add/remove
// via POST/DELETE /api/wishlist. Optimistic local state; the server stays source
// of truth for persistence.
export default function WishlistButton({ productId, name, slug, image, price }) {
  const { toast } = useToast();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/wishlist")
      .then((res) => res.json())
      .then((data) => {
        const items = data.items || [];
        setSaved(items.some((i) => String(i.productId) === String(productId)));
      })
      .catch(() => {});
  }, [productId]);

  const toggle = async () => {
    setBusy(true);
    try {
      if (saved) {
        await fetch("/api/wishlist", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ productId }),
        });
        setSaved(false);
        toast("Removed from saved", { tone: "default" });
      } else {
        await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ productId, name, slug, image, price }),
        });
        setSaved(true);
        toast("Saved to your costumes", { tone: "success" });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      className={`rounded-full border px-3 py-1 text-sm disabled:opacity-50 ${
        saved ? "border-confetti text-confetti" : "border-ink/20 dark:border-white/25"
      }`}
    >
      {saved ? "♥ Saved" : "♡ Save"}
    </button>
  );
}
