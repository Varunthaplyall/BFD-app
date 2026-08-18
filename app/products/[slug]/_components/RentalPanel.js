"use client";

import { useState, useEffect } from "react";
import { formatINR } from "@/lib/format.js";
import { rentalDays } from "@/lib/rental/dates.js";
import { useCart } from "@/components/CartProvider.js";
import { useToast } from "@/components/ToastProvider.js";

// PDP rental panel. Lets the shopper pick a date window, shows live availability
// (fetched from /api/rentals/availability — the server is the source of truth),
// and emits a rent-mode cart item via onAdd. Pure display: pricing is re-derived
// server-side at reservation time.
export default function RentalPanel({ product, variantId, onAdd }) {
  const cart = useCart();
  const { toast } = useToast();
  const add = onAdd || cart.addItem;
  const [startDate, setStartDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [availability, setAvailability] = useState(null);

  useEffect(() => {
    if (!startDate || !returnDate || !variantId) return;
    let cancelled = false;
    fetch(
      `/api/rentals/availability?product=${product.id}&variant=${variantId}&start=${startDate}&return=${returnDate}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setAvailability(data);
      })
      .catch(() => {
        if (!cancelled) setAvailability(null);
      });
    return () => {
      cancelled = true;
    };
  }, [product.id, variantId, startDate, returnDate]);

  const days = startDate && returnDate ? rentalDays(startDate, returnDate) : 0;
  const available = availability?.available ?? null;
  const loading = startDate && returnDate && availability === null;
  const canAdd = available != null && available > 0 && days > 0;

  const handleAdd = () => {
    if (!canAdd) return;
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images?.[0],
      size: (product.variants.find((v) => String(v._id) === String(variantId)) || {}).size,
      color: (product.variants.find((v) => String(v._id) === String(variantId)) || {}).color,
      mode: "rent",
      qty: 1,
      price: product.rentalPricePerDay,
      deposit: product.securityDeposit,
      startDate,
      returnDate,
      stock: null,
    });
    toast("Added to cart (rent)", { tone: "success" });
  };

  return (
    <div className="mt-6 rounded-lg border border-black/10 p-4 dark:border-white/15">
      <h3 className="text-sm font-semibold">Rent this costume</h3>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        {formatINR(product.rentalPricePerDay)}/day · {formatINR(product.securityDeposit)} refundable deposit
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-sm">
          Start date
          <input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 w-full rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25"
          />
        </label>
        <label className="text-sm">
          Return date
          <input
            type="date"
            aria-label="Return date"
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            className="mt-1 w-full rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25"
          />
        </label>
      </div>
      {loading && <p className="mt-2 text-sm text-zinc-500">Checking availability…</p>}
      {!loading && available != null && (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {available > 0 ? `${available} available` : "Fully booked for these dates"} · {days} day{days === 1 ? "" : "s"}
        </p>
      )}
      {/* Deposit is its own line item, never folded into the price (design plan §7.2) */}
      <div className="mt-3 rounded-lg bg-stage-green/10 p-3 text-sm text-stage-green dark:bg-stage-green/20">
        <span className="font-medium">Refundable deposit: {formatINR(product.securityDeposit)}</span>
        <span className="block text-xs text-zinc-500">Returned when the costume comes back.</span>
      </div>
      <button
        type="button"
        onClick={handleAdd}
        disabled={!canAdd}
        className="mt-3 w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black"
      >
        Add to cart (rent)
      </button>
    </div>
  );
}
