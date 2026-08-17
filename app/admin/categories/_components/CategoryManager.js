// app/admin/categories/_components/CategoryManager.js — client
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CategoryManager({ categories }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState(null); // { id, name, slug, description }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function startEdit(cat) {
    setEditing({ id: cat.id, name: cat.name, slug: cat.slug, description: cat.description });
    setName(""); setSlug(""); setDescription("");
  }
  function cancelEdit() {
    setEditing(null);
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const payload = { name, slug, description };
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

  async function remove(cat) {
    if (!confirm(`Delete category "${cat.name}"? It must have no products.`)) return;
    setError("");
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, { method: "DELETE" });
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
        <h2 className="mb-3 text-lg font-semibold">{editing ? "Edit category" : "Add category"}</h2>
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
        <h2 className="mb-3 text-lg font-semibold">Existing categories</h2>
        {categories.length === 0 ? (
          <p className="text-sm text-zinc-500">No categories yet.</p>
        ) : (
          <ul className="divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/15">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>
                  <span className="font-medium">{c.name}</span>
                  <span className="block text-xs text-zinc-400">/{c.slug}</span>
                </span>
                <span className="flex gap-3">
                  <button onClick={() => startEdit(c)} className="text-blue-600 hover:underline">Edit</button>
                  <button onClick={() => remove(c)} className="text-red-600 hover:underline">Delete</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
