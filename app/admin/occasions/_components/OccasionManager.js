// app/admin/occasions/_components/OccasionManager.js — client
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

// Mirrors CategoryManager but posts kind:"occasion" so occasions live in the
// same Category collection as clothing-type occasions (design-build plan §4.1).
// Now supports an optional banner image: upload via the shared upload endpoint
// or paste a URL. The existing-occasions list shows a thumbnail so admins can
// see at a glance which occasions have a photo.
export default function OccasionManager({ occasions }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [editing, setEditing] = useState(null); // { id, name, slug, description, image }
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [busy, setBusy] = useState(false);

  function startEdit(o) {
    setEditing({ id: o.id, name: o.name, slug: o.slug, description: o.description, image: o.image ?? "" });
    setName("");
    setSlug("");
    setDescription("");
    setImage("");
    setUploadError("");
  }
  function cancelEdit() {
    setEditing(null);
    setName("");
    setSlug("");
    setDescription("");
    setImage("");
    setUploadError("");
  }

  // When editing, we edit the working copies above; seed them from the row.
  function beginEdit(o) {
    setName(o.name);
    setSlug(o.slug);
    setDescription(o.description);
    setImage(o.image ?? "");
    setEditing({ id: o.id });
    setUploadError("");
  }

  async function uploadFiles(files) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      for (const f of files) fd.append("files", f);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error((data.errors && data.errors[0]) || data.message || "Upload failed");
      }
      // Use the first returned URL as the cover image.
      setImage(data.urls[0] || "");
    } catch (err) {
      setUploadError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function onFilePicker(e) {
    uploadFiles(Array.from(e.target.files || []));
    e.target.value = "";
  }
  function onDrop(e) {
    e.preventDefault();
    uploadFiles(Array.from(e.dataTransfer.files || []));
  }
  function addImageUrl() {
    const url = document.getElementById("occasion-image-url").value.trim();
    if (!url) return;
    setImage(url);
    document.getElementById("occasion-image-url").value = "";
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const payload = { name, slug, description, image, kind: "occasion" };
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
      cancelEdit();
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
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded border border-black/20 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand dark:border-white/25"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Slug (optional)</label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-from-name"
              className="w-full rounded border border-black/20 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand dark:border-white/25"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full rounded border border-black/20 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand dark:border-white/25"
            />
          </div>

          {/* Banner image */}
          <div>
            <span className="text-sm font-medium">Banner image</span>
            <p className="mb-1 text-xs text-zinc-500">Upload a photo or paste an image URL. Shown on the occasion tile and landing page.</p>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-black/20 p-4 text-center dark:border-white/25"
            >
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {uploading ? "Uploading…" : "Drag & drop an image here"}
              </p>
              <label className="mt-2 cursor-pointer rounded-full bg-brand px-4 py-1.5 text-xs font-medium text-white">
                Choose files
                <input type="file" accept="image/*" onChange={onFilePicker} disabled={uploading} className="hidden" />
              </label>
              <p className="mt-1 text-xs text-zinc-400">PNG · JPG · WEBP · GIF · up to 8 MB each</p>
            </div>
            {uploadError && <p className="mt-1 text-sm text-red-600">{uploadError}</p>}

            {/* Paste-a-URL fallback */}
            <div className="mt-2 flex gap-2">
              <input
                id="occasion-image-url"
                type="url"
                placeholder="…or paste an image URL (https://…)"
                className="flex-1 rounded border border-black/20 p-2 text-sm dark:border-white/25"
              />
              <button type="button" onClick={addImageUrl} className="rounded border border-black/20 px-3 text-sm dark:border-white/25">Add</button>
            </div>

            {/* Thumbnail preview */}
            {image && (
              <div className="mt-3 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="cover preview" className="h-16 w-16 rounded-lg border object-cover" />
                <button
                  type="button"
                  onClick={() => setImage("")}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="rounded-full bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {busy ? "Saving..." : editing ? "Save" : "Add"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-full border border-black/20 px-4 py-2 text-sm dark:border-white/25"
              >
                Cancel
              </button>
            )}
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
              <li key={o.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                {o.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.image} alt={o.name} className="h-10 w-10 rounded border object-cover" />
                ) : (
                  <span className="h-10 w-10 flex-shrink-0 rounded border border-dashed border-black/20 dark:border-white/25" />
                )}
                <span className="flex-1">
                  <span className="font-medium">{o.name}</span>
                  <span className="block text-xs text-zinc-400">/{o.slug}</span>
                </span>
                <span className="flex gap-3">
                  <Link href={`/products?occasion=${o.slug}`} className="text-coral hover:underline">Products</Link>
                  <button onClick={() => beginEdit(o)} className="text-blue-600 hover:underline">Edit</button>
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
