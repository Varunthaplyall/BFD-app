"use client";
import { useState } from "react";
import { findVariant, isCombinationAvailable, stockLabel } from "@/lib/catalog/variants.js";
import AddToCartButton from "./AddToCartButton.js";
import RentalPanel from "./RentalPanel.js";

function OptionButton({ label, active, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded border px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-black/20 dark:border-white/25"
      }`}
    >
      {label}
    </button>
  );
}

export default function VariantSelector({ product }) {
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(null);
  const [mode, setMode] = useState(product.fulfillment?.rental ? "rent" : "buy");

  const selected = size && color ? findVariant(product, size, color) : undefined;
  const label = selected ? stockLabel(selected.stock) : null;

  const supportsBoth = product.fulfillment?.sale && product.fulfillment?.rental;

  return (
    <div className="mt-6">
      {supportsBoth && (
        <div className="mb-4">
          <p className="mb-2 text-sm font-semibold">I want to</p>
          <div className="flex gap-2">
            <OptionButton label="Buy" active={mode === "buy"} onClick={() => setMode("buy")} />
            <OptionButton label="Rent" active={mode === "rent"} onClick={() => setMode("rent")} />
          </div>
        </div>
      )}

      <div className="mb-4">
        <p className="mb-2 text-sm font-semibold">Size</p>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <OptionButton key={s} label={s} active={s === size} onClick={() => setSize(s)} />
          ))}
        </div>
      </div>
      <div className="mb-4">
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

      {mode === "rent" ? (
        selected ? (
          <RentalPanel product={product} variantId={String(selected._id)} />
        ) : (
          <p className="mt-6 text-sm text-zinc-500">Select a size and color to see rental availability.</p>
        )
      ) : (
        <>
          {label && <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>}
          <AddToCartButton product={product} size={size} color={color} />
        </>
      )}
    </div>
  );
}
