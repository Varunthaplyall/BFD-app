// components/ui/Card.js
// Surfaced content container (Phase 16). Rounded, bordered, with responsive
// padding; composes the --radius-card token via Tailwind's rounded-2xl.

export default function Card({ className = "", children }) {
  return (
    <div className={`rounded-2xl border border-black/10 bg-white p-4 dark:border-white/15 dark:bg-zinc-900 ${className}`}>
      {children}
    </div>
  );
}
