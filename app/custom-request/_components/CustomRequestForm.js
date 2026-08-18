"use client";

import { useState } from "react";
import Link from "next/link";
import { validateCustomRequest } from "@/lib/custom/validation.js";

// Customer-facing custom costume request form. Validates client-side, submits to
// /api/custom-requests, and reports success via onSuccess(requestId). Reference
// image upload (Cloudinary) is wired in Phase 16; for now optional text fields.
export default function CustomRequestForm({ onSuccess }) {
  const [values, setValues] = useState({
    characterName: "",
    description: "",
    eventType: "",
    eventDate: "",
    qty: "",
    ageGroup: "",
    sizeOrMeasurements: "",
    budget: "",
    deliveryRequirement: "store",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [done, setDone] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    const validation = validateCustomRequest({
      ...values,
      qty: values.qty === "" ? undefined : Number(values.qty),
      budget: values.budget === "" ? undefined : Number(values.budget),
    });
    if (!validation.ok) {
      const map = {};
      for (const err of validation.errors) {
        const field = err.split(" ")[0];
        if (!map[field]) map[field] = err;
      }
      setErrors(map);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/custom-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...values,
          qty: Number(values.qty),
          budget: values.budget === "" ? undefined : Number(values.budget),
          eventDate: values.eventDate === "" ? undefined : values.eventDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.errors?.[0] || json.message || "Submission failed");
      setDone(true);
      if (onSuccess) onSuccess(json.requestId);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-stage-green/30 bg-stage-green/10 p-6 text-center dark:bg-stage-green/20">
        <p className="font-display text-xl">Request submitted</p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          We&apos;ll message you a quote within 2 days. Meanwhile, browse ready costumes —
          most characters are already in the catalog.
        </p>
        <Link href="/products" className="mt-4 inline-block rounded-full border border-ink/20 px-5 py-2 text-sm font-medium hover:bg-ink/5 dark:border-white/25">
          Browse costumes
        </Link>
      </div>
    );
  }

  const field = (label, name, type = "text", opts = {}) => (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <input
        type={type}
        name={name}
        value={values[name]}
        onChange={handleChange}
        className={`w-full rounded border px-3 py-2 text-sm ${errors[name] ? "border-red-500" : "border-black/20 dark:border-white/25"}`}
        {...opts}
      />
      {errors[name] && <span className="mt-1 block text-sm text-red-600 dark:text-red-400">{errors[name]}</span>}
    </label>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {field("Character / costume name", "characterName")}
      {field("Describe the costume you want", "description")}
      {field("Event type (e.g. school, navratri, party)", "eventType")}
      {field("Event date", "eventDate", "date")}
      {field("Quantity", "qty", "number", { min: 1 })}
      {field("Age group", "ageGroup")}
      {field("Size / measurements", "sizeOrMeasurements")}
      {field("Budget (optional)", "budget", "number", { min: 0 })}
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Delivery</span>
        <select
          name="deliveryRequirement"
          value={values.deliveryRequirement}
          onChange={handleChange}
          className="w-full rounded border border-black/20 px-3 py-2 text-sm dark:border-white/25"
        >
          <option value="store">Pickup from store</option>
          <option value="delivery">Home delivery</option>
        </select>
      </label>
      {apiError && <p className="text-sm text-red-600 dark:text-red-400">{apiError}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
      >
        {submitting ? "Submitting…" : "Submit request"}
      </button>
    </form>
  );
}
