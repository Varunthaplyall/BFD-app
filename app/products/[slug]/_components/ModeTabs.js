"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/CartProvider.js";
import { findVariant, isCombinationAvailable, stockLabel } from "@/lib/catalog/variants.js";
import AddToCartButton from "./AddToCartButton.js";
import RentalPanel from "./RentalPanel.js";

// ModeTabs (design-build plan §7.2): the most important control on the PDP. Renders
// only the modes the product actually supports (fulfillment.sale / .rental, plus
// customAvailable) and swaps the entire details panel. Uses the display font for the
// tabs. Switching is a cross-fade via a keyed wrapper (motion handled in §12).

function OptionButton({ label, active, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`rounded border px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? "border-brand bg-brand text-brand-foreground" : "border-ink/20 dark:border-white/25"
      }`}
    >
      {label}
    </button>
  );
}

function BuyPanel({ product }) {
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(null);
  const selected = size && color ? findVariant(product, size, color) : undefined;

  return (
    <div className="mt-4 space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold">Size</p>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <OptionButton key={s} label={s} active={s === size} onClick={() => setSize(s)} />
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Color</p>
        <div className="flex flex-wrap gap-2">
          {product.colors.map((c) => (
            <OptionButton
              key={c}
              label={c}
              active={c === color}
              disabled={Boolean(size) && !isCombinationAvailable(product, size, c)}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>
      {selected && <p className="text-sm text-zinc-600 dark:text-zinc-400">{stockLabel(selected.stock)}</p>}
      <AddToCartButton product={product} size={size} color={color} />
    </div>
  );
}

export default function ModeTabs({ product }) {
  const supportsBuy = product.fulfillment?.sale;
  const supportsRent = product.fulfillment?.rental;
  const supportsCustom = product.customAvailable;

  const tabs = [
    supportsBuy && { key: "buy", label: "Buy" },
    supportsRent && { key: "rent", label: "Rent" },
    supportsCustom && { key: "custom", label: "Custom-Made" },
  ].filter(Boolean);

  const [mode, setMode] = useState(supportsRent ? "rent" : "buy");

  if (tabs.length === 0) return null;

  return (
    <div>
      <div role="tablist" aria-label="Fulfillment mode" className="flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={mode === t.key}
            onClick={() => setMode(t.key)}
            className={`font-display rounded-full px-5 py-2 text-sm ${
              mode === t.key
                ? "bg-brand text-brand-foreground"
                : "border border-ink/20 dark:border-white/25"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div key={mode} className="motion-safe:animate-[fade_0.18s_ease-out]">
        {mode === "buy" && supportsBuy && <BuyPanel product={product} />}
        {mode === "rent" && supportsRent && <RentalPanel product={product} />}
        {mode === "custom" && supportsCustom && (
          <div className="mt-4 rounded-2xl border border-black/10 bg-paper p-5 dark:border-white/15">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              This costume can be made to order. Tell us your character and we&apos;ll craft it —
              pricing is quoted after we review your request.
            </p>
            <Link
              href={`/custom-request?character=${encodeURIComponent(product.name)}`}
              className="mt-3 inline-block rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-90"
            >
              Get a custom quote
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
