"use client";

import { useEffect, useState } from "react";

// Admin coupon management (Phase 13). Lists coupons and creates new ones via the
// admin API. Toggle/delete are wired in Phase 14's richer admin; here we cover
// the core CRUD so discounts are end-to-end operable.

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [type, setType] = useState("percentage");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/coupons")
      .then((res) => res.json())
      .then((data) => setCoupons(data.coupons || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ code, type, value: Number(value) }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.errors?.[0] || json.message || "Create failed");
      return;
    }
    setCode("");
    setValue("");
    setCoupons((prev) => [{ _id: json.couponId, code, type, value: Number(value), active: true }, ...prev]);
  };

  const toggleActive = async (c) => {
    await fetch(`/api/admin/coupons/${c._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ active: !c.active }),
    });
    setCoupons((prev) => prev.map((x) => (String(x._id) === String(c._id) ? { ...x, active: !x.active } : x)));
  };

  const remove = async (c) => {
    await fetch(`/api/admin/coupons/${c._id}`, { method: "DELETE", credentials: "include" });
    setCoupons((prev) => prev.filter((x) => String(x._id) !== String(c._id)));
  };

  if (loading) return <p className="text-sm text-zinc-500">Loading…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Coupons</h1>
      <form onSubmit={create} className="flex flex-wrap items-end gap-3 rounded-lg border border-black/10 p-4 dark:border-white/15">
        <label className="text-sm">
          <span className="mb-1 block">Code</span>
          <input aria-label="Code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block">Type</span>
          <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)} className="rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25">
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block">Value</span>
          <input aria-label="Value" type="number" min="0" value={value} onChange={(e) => setValue(e.target.value)} className="rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25" />
        </label>
        <button type="submit" className="rounded-full bg-black px-5 py-2 text-sm font-medium text-white dark:bg-white dark:text-black">
          Create coupon
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
      <ul className="divide-y divide-black/10 dark:divide-white/15">
        {coupons.map((c) => (
          <li key={String(c._id)} className="flex items-center justify-between py-2">
            <div>
              <span className="font-medium">{c.code}</span>
              <span className="ml-2 text-sm text-zinc-500">{c.type} · {c.value}{c.type === "percentage" ? "%" : "₹"}</span>
              {!c.active && <span className="ml-2 text-xs text-zinc-400">(inactive)</span>}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => toggleActive(c)} className="rounded border border-black/20 px-2 py-1 text-xs dark:border-white/25">
                {c.active ? "Deactivate" : "Activate"}
              </button>
              <button type="button" onClick={() => remove(c)} className="rounded border border-red-500 px-2 py-1 text-xs text-red-600">
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
