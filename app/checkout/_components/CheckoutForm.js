"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR } from "@/lib/format.js";
import { useCart } from "@/components/CartProvider.js";
import { validateAddress, validateCartItems } from "@/lib/orders/validation.js";
import { calculateSubtotal, calculateShipping, calculateTotal } from "@/lib/orders/pricing.js";
import RazorpayCheckout from "@/components/RazorpayCheckout.js";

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
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, qty: i.qty, size: i.size, color: i.color })), address: values }),
      });
      const json = await res.json();
      if (!res.ok) {
        console.error("Order API error:", json);
        throw new Error(json.errors?.[0] || json.message || "Order failed");
      }
      setOrderId(json.orderId);
      clearCart();
      sessionStorage.removeItem("checkout-address");
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const subtotal = calculateSubtotal(items);
  const shippingFee = calculateShipping(subtotal);
  const total = calculateTotal(subtotal, shippingFee);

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
            <li key={`${item.productId}:${item.size}:${item.color}`} className="flex justify-between text-sm">
              <span>{item.name} × {item.qty}</span>
              <span>{formatINR(item.price * item.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 text-sm border-t border-black/10 dark:border-white/15 pt-2">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{shippingFee === 0 ? "Free" : formatINR(shippingFee)}</span></div>
          <div className="flex justify-between font-semibold"><span>Total</span><span>{formatINR(total)}</span></div>
        </div>
      </aside>
    </div>
  );
}