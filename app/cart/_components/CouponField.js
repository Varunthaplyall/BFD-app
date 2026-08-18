"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider.js";

// Coupon entry on the cart/checkout. Previews the discount via /api/coupons/apply
// (server-validated) and reports the result to the parent via onApply. The final
// discount is always re-computed server-side at order creation.
export default function CouponField({ subtotal, onApply }) {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    if (!code.trim()) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/coupons/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), subtotal }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message || "Invalid coupon");
        toast(json.message || "Invalid coupon", { tone: "error" });
        return;
      }
      if (!json.applicable || json.discount <= 0) {
        setError("Coupon not applicable to this order");
        toast("Coupon not applicable to this order", { tone: "error" });
        return;
      }
      onApply({ code: json.code, discount: json.discount, type: json.type, value: json.value });
      toast(`Coupon ${json.code} applied`, { tone: "success" });
    } catch {
      setError("Could not verify coupon");
      toast("Could not verify coupon", { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-end gap-2">
      <label className="flex-1 text-sm">
        <span className="mb-1 block">Coupon code</span>
        <input
          aria-label="Coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full rounded border border-black/20 px-3 py-2 text-sm dark:border-white/25"
        />
      </label>
      <button
        type="button"
        onClick={apply}
        disabled={busy}
        className="rounded-full border border-ink/20 px-5 py-2 text-sm font-medium disabled:opacity-50 dark:border-white/25"
      >
        Apply
      </button>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
