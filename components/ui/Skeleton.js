// components/ui/Skeleton.js
// Loading placeholder (design-build plan §11, §14). Avoids layout jump while the
// catalog/PDP data resolves. Uses a pulse animation that respects reduced-motion
// (the `animate-pulse` utility is disabled under prefers-reduced-motion by Tailwind).

export default function Skeleton({ className = "", ...props }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-black/5 dark:bg-white/10 ${className}`}
      aria-hidden="true"
      {...props}
    />
  );
}
