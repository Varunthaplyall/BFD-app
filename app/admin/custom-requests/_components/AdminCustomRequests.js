"use client";

import { useEffect, useState } from "react";

const STATUS_OPTIONS = [
  "New", "Reviewing", "Contacted", "QuotationSent", "Approved",
  "InProduction", "Ready", "Delivered", "Completed", "Cancelled",
];

// Admin board for custom requests (Phase 11). Reads /api/admin/custom-requests
// and PATCHes status per row. Quotation/finalPrice entry is a Phase 14 nicety;
// here we expose the status pipeline which drives the fulfilment lifecycle.
export default function AdminCustomRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/custom-requests")
      .then((res) => res.json().then((json) => ({ res, json })))
      .then(({ res, json }) => {
        if (!res.ok) throw new Error(json.message || "Failed to load");
        setRequests(json.requests || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id, status) => {
    const res = await fetch(`/api/admin/custom-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setRequests((prev) => prev.map((r) => (String(r._id) === String(id) ? { ...r, status } : r)));
    }
  };

  if (loading) return <p className="text-sm text-zinc-500">Loading…</p>;
  if (error) return <p className="text-sm text-red-600">{error}</p>;

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Custom requests</h1>
      {requests.length === 0 && <p className="text-sm text-zinc-500">No requests yet.</p>}
      <ul className="divide-y divide-black/10 dark:divide-white/15">
        {requests.map((r) => (
          <li key={String(r._id)} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-[160px]">
              <p className="font-medium">{r.characterName}</p>
              <p className="text-xs text-zinc-500">{r.eventType} · qty {r.qty}</p>
            </div>
            <select
              aria-label={`Status for ${r.characterName}`}
              value={r.status}
              onChange={(e) => updateStatus(r._id, e.target.value)}
              className="rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {r.quotation && (
              <p className="text-xs text-zinc-500">Quote: {r.quotation}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
