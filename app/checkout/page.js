"use client";

import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider.js";
import CheckoutForm from "./_components/CheckoutForm.js";

export default function CheckoutPage() {
  const { items, initialized } = useCart();
  const router = useRouter();

  if (!initialized) return null;

  if (items.length === 0) {
    if (typeof window !== "undefined") router.push("/cart");
    return null;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Checkout</h1>
      <CheckoutForm />
    </div>
  );
}