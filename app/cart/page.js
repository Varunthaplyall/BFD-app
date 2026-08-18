"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatINR } from "@/lib/format.js";
import { useCart } from "@/components/CartProvider.js";
import { cartKey, rentalSubtotalFor, cartTotals } from "@/lib/cart/cart.js";
import CouponField from "./_components/CouponField.js";

export default function CartPage() {
  const { items, updateQty, removeItem } = useCart();
  const [coupon, setCoupon] = useState(null);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl">Your cart is empty</h1>
        <p className="mt-2 text-zinc-500">Looks like you haven&apos;t added anything yet.</p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-90"
        >
          Shop costumes
        </Link>
      </div>
    );
  }

  const buyLines = items.filter((i) => i.mode !== "rent");
  const rentLines = items.filter((i) => i.mode === "rent");
  const totals = cartTotals(items);
  const couponDiscount = coupon && coupon.discount > 0 ? Math.min(coupon.discount, totals.buySubtotal) : 0;

  const onApply = (applied) => {
    setCoupon(applied);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("applied-coupon", JSON.stringify(applied));
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl">Your cart</h1>

      {/* Buying */}
      {buyLines.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Buying</h2>
          <ul className="divide-y divide-black/10 dark:divide-white/15">
            {buyLines.map((item) => (
              <CartRow key={cartKey(item)} item={item} onQty={(q) => updateQty(cartKey(item), q)} onRemove={() => removeItem(cartKey(item))} />
            ))}
          </ul>
        </section>
      )}

      {/* Renting — deposits shown separately so they're never mistaken for a charge */}
      {rentLines.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Renting</h2>
          <ul className="divide-y divide-black/10 dark:divide-white/15">
            {rentLines.map((item) => (
              <CartRow key={cartKey(item)} item={item} onQty={(q) => updateQty(cartKey(item), q)} onRemove={() => removeItem(cartKey(item))} />
            ))}
          </ul>
          <p className="mt-2 text-sm text-stage-green">
            Refundable deposit for rentals: {formatINR(totals.depositTotal)} — returned when costumes come back.
          </p>
        </section>
      )}

      {totals.buySubtotal > 0 && (
        <div className="mt-6 max-w-sm">
          <CouponField subtotal={totals.buySubtotal} onApply={onApply} />
          {coupon && couponDiscount > 0 && (
            <p className="mt-2 text-sm text-green-600 dark:text-green-400">
              {coupon.code} applied: −{formatINR(couponDiscount)}
            </p>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm">
          {totals.buySubtotal > 0 && (
            <p>Items: <span className="font-mono">{formatINR(totals.buySubtotal - couponDiscount)}</span></p>
          )}
          {totals.rentSubtotal > 0 && (
            <p>Rental: <span className="font-mono">{formatINR(totals.rentSubtotal)}</span></p>
          )}
          {totals.depositTotal > 0 && (
            <p className="text-stage-green">Deposit (refundable): <span className="font-mono">{formatINR(totals.depositTotal)}</span></p>
          )}
          <p className="mt-1 text-lg font-semibold">Total: <span className="font-mono">{formatINR(totals.grandTotal - couponDiscount)}</span></p>
        </div>
        <div className="flex gap-3">
          {rentLines.length > 0 && (
            <Link href="/checkout?mode=rent" className="rounded-full border border-ink/20 px-6 py-3 text-sm font-medium hover:bg-ink/5 dark:border-white/25">
              Checkout rentals
            </Link>
          )}
          <Link href="/checkout" className="rounded-full bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-90">
            Proceed to checkout
          </Link>
        </div>
      </div>
    </div>
  );
}

function CartRow({ item, onQty, onRemove }) {
  const lineTotal = item.mode === "rent" ? rentalSubtotalFor(item) : item.price * item.qty;
  return (
    <li className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <Link href={`/products/${item.slug}`} className="flex items-center gap-4">
        <Image src={item.image} alt={item.name} width={80} height={80} className="rounded-lg bg-zinc-100 object-cover dark:bg-zinc-900" />
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-sm text-zinc-500">{item.size} / {item.color}</p>
          {item.mode === "rent" ? (
            <p className="text-xs text-stage-green">
              Rent · {item.startDate} → {item.returnDate} · {formatINR(item.deposit)} deposit
            </p>
          ) : (
            <p className="text-sm font-medium">{formatINR(item.price)}</p>
          )}
        </div>
      </Link>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 rounded border">
          <button type="button" onClick={() => onQty(item.qty - 1)} disabled={item.qty <= 1} aria-label="Decrease quantity" className="px-2 py-1 disabled:opacity-40 disabled:cursor-not-allowed">−</button>
          <span className="w-8 text-center">{item.qty}</span>
          <button type="button" onClick={() => onQty(item.qty + 1)} disabled={item.stock != null && item.qty >= item.stock} aria-label="Increase quantity" className="px-2 py-1 disabled:opacity-40 disabled:cursor-not-allowed">+</button>
        </div>
        <p className="w-24 text-right font-medium">{item.mode === "rent" ? `₹${lineTotal} + deposit` : formatINR(lineTotal)}</p>
        <button type="button" onClick={onRemove} className="text-sm text-zinc-500 hover:underline">Remove</button>
      </div>
    </li>
  );
}
