"use client";

import { useEffect, useState } from "react";

// Admin review moderation board (Phase 12). Lists reviews (default: Pending) and
// lets an admin Approve/Reject via PATCH /api/admin/reviews/[id]. Approved ones
// are removed from the pending view.

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/reviews")
      .then((res) => res.json())
      .then((data) => setReviews(data.reviews || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const moderate = async (id, status) => {
    const res = await fetch(`/api/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    if (res.ok) setReviews((prev) => prev.filter((r) => String(r._id) !== String(id)));
  };

  if (loading) return <p className="text-sm text-zinc-500">Loading…</p>;
  if (error) return <p className="text-sm text-red-600">{error}</p>;

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Review moderation</h1>
      {reviews.length === 0 && <p className="text-sm text-zinc-500">No reviews to moderate.</p>}
      <ul className="divide-y divide-black/10 dark:divide-white/15">
        {reviews.map((r) => (
          <li key={String(r._id)} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-[200px]">
              <p className="font-medium">{r.title}</p>
              <p className="text-xs text-zinc-500">{r.body} · {r.rating}★</p>
            </div>
            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs dark:bg-amber-900">{r.status}</span>
            <button
              type="button"
              onClick={() => moderate(r._id, "Approved")}
              className="rounded border border-green-500 px-3 py-1 text-sm text-green-600"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => moderate(r._id, "Rejected")}
              className="rounded border border-red-500 px-3 py-1 text-sm text-red-600"
            >
              Reject
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
