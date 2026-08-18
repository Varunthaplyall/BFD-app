// app/admin/orders/_components/OrderList.js — client
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR } from "@/lib/format.js";

export default function OrderList({ orders, statusOptions }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function changeStatus(order, status) {
    setBusyId(order.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  const dateFmt = (iso) => (iso ? new Date(iso).toLocaleDateString("en-IN") : "—");

  if (orders.length === 0) {
    return <p className="py-12 text-center text-zinc-500">No orders yet.</p>;
  }

  return (
    <div>
      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="rounded-lg border border-black/10 p-4 dark:border-white/15">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Order #{o.id.slice(-6)}</p>
                <p className="text-xs text-zinc-500">{dateFmt(o.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs ${o.paymentStatus === "paid" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                  {o.paymentStatus}
                </span>
                <span className="text-sm font-semibold">{formatINR(o.total)}</span>
              </div>
            </div>

            <div className="mt-3 text-sm">
              <p className="text-zinc-600 dark:text-zinc-400">
                Customer: {o.user?.name || "—"} ({o.user?.email || "—"})
              </p>
              <ul className="mt-1 list-inside list-disc text-zinc-600 dark:text-zinc-400">
                {o.items.map((it, i) => (
                  <li key={i}>
                    {it.product?.name || "Product"} × {it.qty} ({it.size}/{it.color}) — {formatINR(it.price * it.qty)}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-zinc-500">
                Ship to: {o.shippingAddress?.name}, {o.shippingAddress?.line1}, {o.shippingAddress?.city} {o.shippingAddress?.pincode}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="text-sm font-medium" htmlFor={`status-${o.id}`}>Status</label>
              <select
                id={`status-${o.id}`}
                value={o.orderStatus}
                disabled={busyId === o.id}
                onChange={(e) => changeStatus(o, e.target.value)}
                className="rounded border border-black/20 p-1.5 text-sm dark:border-white/25"
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
