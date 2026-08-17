"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR } from "@/lib/format.js";
import { useCart } from "@/components/CartProvider.js";
import { validateAddress, validateCartItems } from "@/lib/orders/validation.js";
import { calculateShipping } from "@/lib/orders/pricing.js";
import { cartTotals } from "@/lib/cart/cart.js";
import { splitCartByMode } from "@/lib/checkout/splitCart.js";
import RazorpayCheckout from "@/components/RazorpayCheckout.js";

// Calendar days for a rental line (inclusive) — mirrors lib/rental/dates.js.
function rentalDaysCount(line) {
  const start = new Date(line.startDate);
  const ret = new Date(line.returnDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const retDay = Date.UTC(ret.getUTCFullYear(), ret.getUTCMonth(), ret.getUTCDate());
  return Math.max(1, Math.round((retDay - startDay) / msPerDay) + 1);
}

const FIELDS = [
  { name: "name", label: "Full name", type: "text", required: true },
  { name: "line1", label: "Address line 1", type: "text", required: true },
  { name: "line2", label: "Address line 2 (optional)", type: "text", required: false },
  { name: "city", label: "City", type: "text", required: true },
  { name: "state", label: "State", type: "text", required: true },
  { name: "pincode", label: "PIN code", type: "text", required: true, maxLength: 6 },
  { name: "phone", label: "Phone", type: "tel", required: true, maxLength: 10 },
];

export default function CheckoutForm() {
  const { items, clearCart } = useCart();
  const router = useRouter();
  const [values, setValues] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("checkout-address");
      if (saved) return JSON.parse(saved);
    }
    return { name: "", line1: "", line2: "", city: "", state: "", pincode: "", phone: "" };
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [orderId, setOrderId] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
    if (typeof window !== "undefined") {
      sessionStorage.setItem("checkout-address", JSON.stringify({ ...values, [name]: value }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const validation = validateAddress({ [name]: value });
    if (!validation.ok) setErrors((prev) => ({ ...prev, [name]: validation.errors[0] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    const itemValidation = validateCartItems(items);
    const addressValidation = validateAddress(values);
    if (!itemValidation.ok || !addressValidation.ok) {
      const allErrors = [...(itemValidation.errors || []), ...(addressValidation.errors || [])];
      const errorMap = {};
      for (const err of allErrors) {
        const field = err.split(" ")[0].toLowerCase();
        if (!errorMap[field]) errorMap[field] = err;
      }
      setErrors(errorMap);
      return;
    }
    setSubmitting(true);
    try {
      // 1) Reserve any rental lines first (server re-validates stock/dates).
      const { rent, buy } = splitCartByMode(items);
      for (const line of rent) {
        const res = await fetch("/api/rentals/reserve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            items: [
              {
                productId: line.productId,
                variantId: line.variantId,
                qty: line.qty,
              },
            ],
            startDate: line.startDate,
            returnDate: line.returnDate,
            pickupMethod: line.pickupMethod || "store",
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.errors?.[0] || json.message || "Reservation failed");
        }
      }

      // 2) Place the buy order (if any buy lines remain).
      if (buy.length > 0) {
        let coupon = null;
        if (typeof window !== "undefined") {
          const stored = sessionStorage.getItem("applied-coupon");
          if (stored) {
            try { coupon = JSON.parse(stored); } catch { coupon = null; }
          }
        }
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            items: buy.map((i) => ({ productId: i.productId, qty: i.qty, size: i.size, color: i.color })),
            address: values,
            couponCode: coupon?.code || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          console.error("Order API error:", json);
          throw new Error(json.errors?.[0] || json.message || "Order failed");
        }
        setOrderId(json.orderId);
      } else {
        setOrderId("rental");
      }
      clearCart();
      sessionStorage.removeItem("checkout-address");
      sessionStorage.removeItem("applied-coupon");
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const totals = cartTotals(items);
  const shippingFee = calculateShipping(totals.buySubtotal);
  const total = totals.buySubtotal + shippingFee + totals.rentSubtotal + totals.depositTotal;

  return (
    <div className="flex flex-col gap-8 sm:grid sm:grid-cols-3">
      <section className="sm:col-span-2">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.name} className={f.name === "line2" ? "sm:col-span-2" : ""}>
                <label htmlFor={f.name} className="block text-sm font-medium mb-1">
                  {f.label}
                </label>
                <input
                  id={f.name}
                  name={f.name}
                  type={f.type}
                  maxLength={f.maxLength}
                  value={values[f.name] || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`w-full rounded border px-3 py-2 text-sm ${
                    errors[f.name] ? "border-red-500 focus:ring-red-500" : "border-black/20 dark:border-white/25"
                  }`}
                />
                {errors[f.name] && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors[f.name]}</p>}
              </div>
            ))}
          </div>
          {apiError && <p className="text-red-600 dark:text-red-400">{apiError}</p>}
          {orderId ? (
            <RazorpayCheckout
              orderId={orderId}
              total={total}
              onSuccess={() => router.push(`/checkout/success?orderId=${orderId}`)}
              onError={(msg) => setApiError(msg)}
            />
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black"
            >
              {submitting ? "Placing order..." : "Place order"}
            </button>
          )}
        </form>
      </section>
      <aside className="border rounded-lg p-4 bg-zinc-50 dark:bg-zinc-900 dark:border-white/15">
        <h2 className="mb-4 text-lg font-semibold">Order summary</h2>
        <ul className="space-y-3 mb-4">
          {items.map((item) => (
            <li key={`${item.productId}:${item.size}:${item.color}:${item.mode}`} className="flex justify-between text-sm">
              <span>
                {item.name} × {item.qty}
                {item.mode === "rent" ? " (rent)" : ""}
              </span>
              <span>
                {item.mode === "rent"
                  ? formatINR(item.price * rentalDaysCount(item))
                  : formatINR(item.price * item.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 text-sm border-t border-black/10 dark:border-white/15 pt-2">
          {totals.buySubtotal > 0 && (
            <div className="flex justify-between"><span>Items</span><span>{formatINR(totals.buySubtotal)}</span></div>
          )}
          {totals.rentSubtotal > 0 && (
            <div className="flex justify-between"><span>Rental</span><span>{formatINR(totals.rentSubtotal)}</span></div>
          )}
          {totals.depositTotal > 0 && (
            <div className="flex justify-between"><span>Deposit (refundable)</span><span>{formatINR(totals.depositTotal)}</span></div>
          )}
          <div className="flex justify-between"><span>Shipping</span><span>{shippingFee === 0 ? "Free" : formatINR(shippingFee)}</span></div>
          <div className="flex justify-between font-semibold"><span>Total</span><span>{formatINR(total)}</span></div>
        </div>
      </aside>
    </div>
  );
}