"use client";

import { useState } from "react";
import { useCart } from "@/components/CartProvider.js";
import { useToast } from "@/components/ToastProvider.js";

export default function AddToCartButton({ product, size, color, disabled = false }) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [added, setAdded] = useState(false);

  if (!size || !color) {
    return (
      <button
        type="button"
        disabled
        className="mt-6 w-full rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground disabled:cursor-not-allowed disabled:opacity-50 dark:bg-brand dark:text-brand-foreground"
      >
        Add to cart
      </button>
    );
  }

  const variant = product.variants.find((v) => v.size === size && v.color === color);
  const stock = variant?.stock ?? 0;
  if (stock === 0) disabled = true;

  const handleClick = () => {
    if (disabled) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images[0],
      size,
      color,
      qty: 1,
      stock,
    });
    setAdded(true);
    toast("Added to cart", { tone: "success" });
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || added}
      className="mt-6 w-full rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground disabled:cursor-not-allowed disabled:opacity-50 dark:bg-brand dark:text-brand-foreground"
    >
      {added ? "Added" : "Add to cart"}
    </button>
  );
}