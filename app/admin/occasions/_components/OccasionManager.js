// app/admin/occasions/_components/OccasionManager.js — client
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

// Mirrors CategoryManager but posts kind:"occasion" so occasions live in the same
// Category collection as clothing-type occasions (design-build plan §4.1).
export default function OccasionManager({ occasions }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState(null); // { id, name, slug, description }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function startEdit(o) {
    setEditing({ id: o.id, name: o.name, slug: o.slug, description: o.description });
    setName(""); setSlug(""); setDescription("");
  }
  function cancelEdit() {
    setEditing(null);
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const payload = { name, slug, description, kind: "occasion" };
    const url = editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories";
    const method = editing ? "PUT" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError((data.errors || ["Failed"]).join(", "));
        return;
      }
      setName(""); setSlug(""); setDescription("");
      setEditing(null);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(o) {
    if (!confirm(`Delete occasion "${o.name}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/admin/categories/${o.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError((data.errors || ["Failed"]).join(", "));
        return;
      }
      router.refresh();
    } catch {
      setError("Network error.");
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h2 className="mb-3 text-lg font-semibold">{editing ? "Edit occasion" : "Add occasion"}</h2>
        <form onSubmit={submit} className="space-y-3">
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-black/20 p-2 text-sm dark:border-white/25" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Slug (optional)</label>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-from-name" className="w-full rounded border border-black/20 p-2 text-sm dark:border-white/25" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="w-full rounded border border-black/20 p-2 text-sm dark:border-white/25" />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="rounded-full bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black">
              {busy ? "Saving..." : editing ? "Save" : "Add"}
            </button>
            {editing && <button type="button" onClick={cancelEdit} className="rounded-full border border-black/20 px-4 py-2 text-sm dark:border-white/25">Cancel</button>}
          </div>
        </form>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Existing occasions</h2>
        {occasions.length === 0 ? (
          <p className="text-sm text-zinc-500">No occasions yet.</p>
        ) : (
          <ul className="divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/15">
            {occasions.map((o) => (
              <li key={o.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>
                  <span className="font-medium">{o.name}</span>
                  <span className="block text-xs text-zinc-400">/{o.slug}</span>
                </span>
                <span className="flex gap-3">
                  <Link href={`/products?occasion=${o.slug}`} className="text-indigo-600 hover:underline dark:text-indigo-400">Products</Link>
                  <button onClick={() => startEdit(o)} className="text-blue-600 hover:underline">Edit</button>
                  <button onClick={() => remove(o)} className="text-red-600 hover:underline">Delete</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
