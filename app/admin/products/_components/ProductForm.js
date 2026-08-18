// app/admin/products/_components/ProductForm.js — client
// Shared form for create (when product === null) and edit. Manages dynamic
// variants (size/color/stock) and image URL lists. Posts to the admin API.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function emptyVariant() {
  return { size: "", color: "", stock: 0 };
}

export default function ProductForm({ product, categories, occasions = [] }) {
  const router = useRouter();
  const isEdit = Boolean(product);

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product?.price ?? "");
  const [compareAtPrice, setCompareAtPrice] = useState(product?.compareAtPrice ?? "");
  const [occasion, setOccasion] = useState(product?.occasion ?? []);
  const [variants, setVariants] = useState(
    product?.variants?.length ? product.variants.map((v) => ({ size: v.size, color: v.color, stock: v.stock })) : [emptyVariant()]
  );
  const [images, setImages] = useState(product?.images ?? []);
  const [imageInput, setImageInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [isActive, setIsActive] = useState(product?.isActive !== false);
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  function updateVariant(index, field, value) {
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
  }
  function addVariant() {
    setVariants((prev) => [...prev, emptyVariant()]);
  }
  function removeVariant(index) {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }
  function addImage() {
    const url = imageInput.trim();
    if (!url) return;
    setImages((prev) => [...prev, url]);
    setImageInput("");
  }
  function removeImage(index) {
    setImages((prev) => prev.filter((_, i) => i !== index));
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
      setImages((prev) => [...prev, ...data.urls]);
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
    setDragOver(false);
    uploadFiles(Array.from(e.dataTransfer.files || []));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors([]);
    setSubmitting(true);
    const payload = {
      name,
      slug,
      description,
      price,
      compareAtPrice,
      variants: variants.map((v) => ({ ...v, stock: Number(v.stock) })),
      images,
      occasion,
      isActive,
    };
    const url = isEdit ? `/api/admin/products/${product.id}` : "/api/admin/products";
    const method = isEdit ? "PUT" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.errors || [data.message || "Something went wrong"]);
        return;
      }
      router.push("/admin/products");
      router.refresh();
    } catch {
      setErrors(["Network error. Please try again."]);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {errors.length > 0 && (
        <ul role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950">
          {errors.map((err, i) => <li key={i}>{err}</li>)}
        </ul>
      )}

      <Field label="Name" value={name} onChange={setName} required />
      <Field label="Slug (optional — auto-derived from name)" value={slug} onChange={setSlug} placeholder="blue-tee" />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Description</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full rounded border border-black/20 p-2 text-sm dark:border-white/25" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Price (INR)" type="number" min="0" value={price} onChange={setPrice} required />
        <Field label="Compare-at price (optional)" type="number" min="0" value={compareAtPrice} onChange={setCompareAtPrice} />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Occasions (groups this product on the storefront)</span>
        {occasions.length === 0 ? (
          <p className="text-sm text-zinc-500">
            No occasions yet — create one in{" "}
            <Link href="/admin/occasions" className="underline">Occasions</Link>.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {occasions.map((o) => {
              const checked = occasion.includes(o.slug);
              return (
                <label key={o.slug} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setOccasion((prev) =>
                        e.target.checked ? [...prev, o.slug] : prev.filter((s) => s !== o.slug)
                      )
                    }
                  />
                  {o.name}
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium">Variants (size / color / stock)</span>
          <button type="button" onClick={addVariant} className="text-xs font-medium text-blue-600 hover:underline">+ Add variant</button>
        </div>
        <div className="space-y-2">
          {variants.map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <input placeholder="Size" value={v.size} onChange={(e) => updateVariant(i, "size", e.target.value)} className="w-1/3 rounded border border-black/20 p-2 text-sm dark:border-white/25" />
              <input placeholder="Color" value={v.color} onChange={(e) => updateVariant(i, "color", e.target.value)} className="w-1/3 rounded border border-black/20 p-2 text-sm dark:border-white/25" />
              <input type="number" min="0" placeholder="Stock" value={v.stock} onChange={(e) => updateVariant(i, "stock", e.target.value)} className="w-1/4 rounded border border-black/20 p-2 text-sm dark:border-white/25" />
              <button type="button" onClick={() => removeVariant(i)} disabled={variants.length === 1} className="text-sm text-red-600 hover:underline disabled:opacity-40">Remove</button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <span className="text-sm font-medium">Images</span>
        <p className="mb-1 text-xs text-zinc-500">Upload photos or paste an image URL.</p>

        {/* Drop zone + file picker */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
            dragOver ? "border-brand bg-brand/5" : "border-black/20 dark:border-white/25"
          }`}
        >
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {uploading ? "Uploading…" : "Drag & drop images here"}
          </p>
          <label className="mt-2 cursor-pointer rounded-full bg-black px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-black">
            Choose files
            <input type="file" accept="image/*" multiple className="hidden" onChange={onFilePicker} disabled={uploading} />
          </label>
          <p className="mt-1 text-xs text-zinc-400">PNG · JPG · WEBP · GIF · up to 8 MB each</p>
        </div>

        {uploadError && <p className="mt-1 text-sm text-red-600">{uploadError}</p>}

        {/* Paste-a-URL fallback */}
        <div className="mt-2 flex gap-2">
          <input
            value={imageInput}
            onChange={(e) => setImageInput(e.target.value)}
            placeholder="…or paste an image URL (https://…)"
            className="flex-1 rounded border border-black/20 p-2 text-sm dark:border-white/25"
          />
          <button type="button" onClick={addImage} className="rounded border border-black/20 px-3 text-sm dark:border-white/25">Add</button>
        </div>

        {/* Thumbnails */}
        {images.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((img, i) => (
              <div key={i} className="group relative aspect-square overflow-hidden rounded-lg border border-black/10 dark:border-white/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt={`Image ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">Cover</span>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute right-1 top-1 hidden rounded-full bg-red-600 px-1.5 text-xs text-white group-hover:block"
                  aria-label="Remove image"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        {images.length === 0 && <p className="mt-1 text-xs text-zinc-400">No images yet — the first image becomes the cover.</p>}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
        Active (visible in store)
      </label>

      <button type="submit" disabled={submitting} className="w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black">
        {submitting ? "Saving..." : isEdit ? "Save changes" : "Create product"}
      </button>
    </form>
  );
}

function Field({ label, value, onChange, required, type = "text", min, placeholder }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium">
        {label}{required && <span className="text-red-500"> *</span>}
      </label>
      <input
        type={type}
        min={min}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-black/20 p-2 text-sm dark:border-white/25"
      />
    </div>
  );
}
