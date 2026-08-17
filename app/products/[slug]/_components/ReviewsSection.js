"use client";

import { useEffect, useState } from "react";

// Product reviews: shows approved reviews and a submit form. New reviews land as
// Pending (moderated by admin) — the list only ever renders Approved. The
// "thank you, pending" state avoids implying instant publication.
export default function ReviewsSection({ productId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch(`/api/reviews?product=${productId}`)
      .then((res) => res.json())
      .then((data) => setReviews(data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [productId]);

  const submit = async (e) => {
    e.preventDefault();
    setMessage("");
    if (!rating) {
      setMessage("Please choose a rating.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ product: productId, rating: Number(rating), title, body }),
      });
      if (!res.ok) throw new Error("Submit failed");
      setMessage("Thanks! Your review is pending moderation.");
      setTitle("");
      setBody("");
      setRating("");
    } catch {
      setMessage("Could not submit your review. Please sign in and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold">Reviews</h2>
      {loading ? (
        <p className="mt-2 text-sm text-zinc-500">Loading…</p>
      ) : reviews.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">No reviews yet. Be the first!</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {reviews.map((r) => (
            <li key={String(r._id)} className="rounded-lg border border-black/10 p-4 dark:border-white/15">
              <div className="flex items-center gap-2">
                <span className="font-medium">{r.title}</span>
                <span className="text-sm text-amber-500">{"★".repeat(r.rating)}</span>
              </div>
              {r.body && <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{r.body}</p>}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-6 space-y-3 rounded-lg border border-black/10 p-4 dark:border-white/15">
        <h3 className="text-sm font-semibold">Write a review</h3>
        <label className="block text-sm">
          <span className="mb-1 block">Rating</span>
          <select
            aria-label="Rating"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            className="rounded border border-black/20 px-2 py-1 text-sm dark:border-white/25"
          >
            <option value="">Select…</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n} ★</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block">Title</span>
          <input
            aria-label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded border border-black/20 px-3 py-2 text-sm dark:border-white/25"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block">Comment</span>
          <textarea
            aria-label="Comment"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            className="w-full rounded border border-black/20 px-3 py-2 text-sm dark:border-white/25"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-black px-6 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {submitting ? "Submitting…" : "Submit review"}
        </button>
        {message && <p className="text-sm text-zinc-600 dark:text-zinc-400">{message}</p>}
      </form>
    </section>
  );
}
