"use client";

import { useEffect, useState } from "react";
import { formatINR } from "@/lib/format.js";

// OrdersList (design-build plan §10): the user's order history rendered in the
// "paperwork" treatment — sharp edges, monospace figures, status shown as a stamp.
// Reads from GET /api/orders (user-scoped). No schema change; additive route.

const STATUS_LABEL = {
  placed: "Placed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function StatusStamp({ status }) {
  const tone =
    status === "cancelled"
      ? "border-red-500 text-red-600"
      : status === "delivered"
      ? "border-stage-green text-stage-green"
      : "border-ink/40 text-ink dark:border-white/50 dark:text-white";
  return (
    <span className={`inline-block border px-2 py-0.5 font-mono text-xs uppercase tracking-wide ${tone}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

function OrderCard({ order }) {
  return (
    <article className="border border-black/15 bg-paper p-4 dark:border-white/15 dark:bg-paper">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-sm">#{order.id.slice(-8).toUpperCase()}</p>
          <p className="text-xs text-zinc-500">
            {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            {" · "}
            {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
          </p>
        </div>
        <StatusStamp status={order.orderStatus} />
      </div>
      <ul className="mt-3 space-y-1 border-t border-dashed border-black/15 pt-3 text-sm dark:border-white/15">
        {order.items.map((it, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span className="truncate">
              {it.name}
              {it.size ? ` · ${it.size}` : ""}
              {it.color ? ` / ${it.color}` : ""}
              {it.mode === "rent" ? " (rent)" : ""}
            </span>
            <span className="shrink-0 font-mono">×{it.qty}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex justify-between border-t border-black/15 pt-2 text-sm dark:border-white/15">
        <span className="text-zinc-500">Total</span>
        <span className="font-mono font-semibold">{formatINR(order.total)}</span>
      </div>
    </article>
  );
}

export default function OrdersList() {
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((data) => {
        if (active) setOrders(data.orders || []);
      })
      .catch(() => active && setOrders([]));
    return () => {
      active = false;
    };
  }, []);

  if (orders === null) return <div className="py-12 text-zinc-500">Loading your orders…</div>;
  if (orders.length === 0) return null; // caller renders EmptyOrders

  return (
    <div className="space-y-4">
      {orders.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
    </div>
  );
}
