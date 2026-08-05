"use client";

// Cart behavior lands in Phase 4. This renders the CTA in a disabled state so
// the page reads as complete; Phase 4 replaces `disabled` with the add action.
export default function AddToCartButton({ disabled = true }) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="mt-6 w-full rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black"
    >
      Add to cart (coming soon)
    </button>
  );
}
