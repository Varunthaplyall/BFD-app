// components/ui/Badge.js
// Small status pill (Phase 16). `tone` maps to a color treatment; defaults to a
// neutral pill. Used for order/rental/review statuses and product badges.

const TONES = {
  neutral: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
  success: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200",
  warning: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200",
  info: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200",
  // Phase 17 accents
  brand: "bg-brand/15 text-brand dark:bg-brand/25",
  marigold: "bg-marigold/15 text-[#8a5a00] dark:bg-marigold/25 dark:text-marigold",
  stage: "bg-stage-green/15 text-stage-green dark:bg-stage-green/25 dark:text-stage-green",
  confetti: "bg-confetti/15 text-confetti dark:bg-confetti/25 dark:text-confetti",
};

export default function Badge({ tone = "neutral", className = "", children }) {
  const base = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium";
  return <span className={`${base} ${TONES[tone] || TONES.neutral} ${className}`}>{children}</span>;
}
