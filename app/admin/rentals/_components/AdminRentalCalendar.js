"use client";

import { useEffect, useState } from "react";

// Admin rental calendar (Phase 14). Shows reservations active in the chosen month
// as a list grouped by start date — a lightweight ops view of what's out/booked.

function monthKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function AdminRentalCalendar() {
  const [month, setMonth] = useState(monthKey(new Date()));
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/rentals/calendar?month=${month}`)
      .then((res) => res.json())
      .then((data) => setReservations(data.reservations || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [month]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">Rental calendar</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25"
        />
      </div>
      {loading ? (
        <p className="text-sm text-zinc-500">Loading…</p>
      ) : reservations.length === 0 ? (
        <p className="text-sm text-zinc-500">No rentals in this month.</p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/15">
          {reservations.map((r) => (
            <li key={String(r._id)} className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium">{r.items.map((i) => i.name).join(", ")}</p>
                <p className="text-xs text-zinc-500">
                  {new Date(r.startDate).toLocaleDateString()} → {new Date(r.returnDate).toLocaleDateString()}
                </p>
              </div>
              <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs dark:bg-indigo-900">{r.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
