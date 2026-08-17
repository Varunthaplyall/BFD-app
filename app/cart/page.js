"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatINR } from "@/lib/format.js";
import { useCart } from "@/components/CartProvider.js";
import { cartKey, rentalSubtotalFor, cartTotals } from "@/lib/cart/cart.js";
import CouponField from "./_components/CouponField.js";

export default function CartPage() {
  const { items, updateQty, removeItem, subtotal } = useCart();
  const [coupon, setCoupon] = useState(null);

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

  const rentLines = items.filter((i) => i.mode === "rent");
  const totals = cartTotals(items);
  const buySubtotal = totals.buySubtotal;
  const couponDiscount = coupon && coupon.discount > 0 ? Math.min(coupon.discount, buySubtotal) : 0;

  const onApply = (applied) => {
    setCoupon(applied);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("applied-coupon", JSON.stringify(applied));
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Cart</h1>
      <ul className="divide-y divide-black/10 dark:divide-white/15">
        {items.map((item) => {
          const key = cartKey(item);
          const lineTotal =
            item.mode === "rent" ? rentalSubtotalFor(item) : item.price * item.qty;
          return (
            <li key={key} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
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
                  {item.mode === "rent" ? (
                    <p className="text-xs text-indigo-600 dark:text-indigo-400">
                      Rent · {item.startDate} → {item.returnDate} · ₹{item.deposit} deposit
                    </p>
                  ) : (
                    <p className="text-sm font-medium">{formatINR(item.price)}</p>
                  )}
                </div>
              </Link>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 border rounded">
                  <button
                    type="button"
                    onClick={() => updateQty(key, item.qty - 1)}
                    disabled={item.qty <= 1}
                    className="px-2 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-8 text-center">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(key, item.qty + 1)}
                    disabled={item.stock != null && item.qty >= item.stock}
                    className="px-2 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <p className="w-24 text-right font-medium">
                  {item.mode === "rent" ? `₹${lineTotal} + deposit` : formatINR(lineTotal)}
                </p>
                <button
                  type="button"
                  onClick={() => removeItem(key)}
                  className="text-sm text-zinc-500 hover:underline"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {buySubtotal > 0 && (
        <div className="mt-6 max-w-sm">
          <CouponField subtotal={buySubtotal} onApply={onApply} />
          {coupon && couponDiscount > 0 && (
            <p className="mt-2 text-sm text-green-600 dark:text-green-400">
              {coupon.code} applied: −{formatINR(couponDiscount)}
            </p>
          )}
        </div>
      )}

      <div className="mt-6 flex justify-between items-center">
        <p className="text-lg font-semibold">Subtotal: {formatINR(subtotal)}</p>
        <div className="flex gap-3">
          {rentLines.length > 0 && (
            <Link
              href="/checkout?mode=rent"
              className="rounded-full border border-black/20 px-6 py-3 text-sm font-medium dark:border-white/25"
            >
              Checkout rentals
            </Link>
          )}
          <Link
            href="/checkout"
            className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
          >
            Proceed to checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
