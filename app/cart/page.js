"use client";

import Link from "next/link";
import Image from "next/image";
import { formatINR } from "@/lib/format.js";
import { useCart } from "@/components/CartProvider.js";

export default function CartPage() {
  const { items, updateQty, removeItem, subtotal } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-zinc-500">Looks like you haven&apos;t added anything yet.</p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
        >
          Shop now
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Cart</h1>
      <ul className="divide-y divide-black/10 dark:divide-white/15">
        {items.map((item) => (
          <li key={`${item.productId}:${item.size}:${item.color}`} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <Link href={`/products/${item.slug}`} className="flex items-center gap-4">
              <Image
                src={item.image}
                alt={item.name}
                width={80}
                height={80}
                className="rounded-lg bg-zinc-100 object-cover dark:bg-zinc-900"
              />
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-zinc-500">{item.size} / {item.color}</p>
                <p className="text-sm font-medium">{formatINR(item.price)}</p>
              </div>
            </Link>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 border rounded">
                <button
                  type="button"
                  onClick={() => updateQty(`${item.productId}:${item.size}:${item.color}`, item.qty - 1)}
                  disabled={item.qty <= 1}
                  className="px-2 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="w-8 text-center">{item.qty}</span>
                <button
                  type="button"
                  onClick={() => updateQty(`${item.productId}:${item.size}:${item.color}`, item.qty + 1)}
                  disabled={item.stock != null && item.qty >= item.stock}
                  className="px-2 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <p className="w-24 text-right font-medium">{formatINR(item.price * item.qty)}</p>
              <button
                type="button"
                onClick={() => removeItem(`${item.productId}:${item.size}:${item.color}`)}
                className="text-sm text-zinc-500 hover:underline"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-between items-center">
        <p className="text-lg font-semibold">Subtotal: {formatINR(subtotal)}</p>
        <Link
          href="/checkout"
          className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
        >
          Proceed to checkout
        </Link>
      </div>
    </div>
  );
}