"use client";

import { useEffect, useState } from "react";
import EmptyOrders from "../../_components/EmptyOrders.js";
import OrdersList from "./OrdersList.js";

// Decides between the order list and the empty state after a client fetch
// (design-build plan §10). The parent page is a server component (auth/redirect),
// so this stays a separate client component.
export default function OrdersOrEmpty() {
  const [state, setState] = useState("loading");

  useEffect(() => {
    let active = true;
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((data) => {
        if (!active) return;
        setState((data.orders || []).length === 0 ? "empty" : "orders");
      })
      .catch(() => active && setState("empty"));
    return () => {
      active = false;
    };
  }, []);

  if (state === "orders") return <OrdersList />;
  if (state === "empty") return <EmptyOrders />;
  return <div className="py-12 text-zinc-500">Loading your orders…</div>;
}
