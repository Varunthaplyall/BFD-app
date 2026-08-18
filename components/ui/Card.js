// components/ui/Card.js
// Surfaced content container (Phase 16). Rounded, bordered, paper surface;
// composes the --radius-card token via Tailwind's rounded-2xl. Extended in
// Phase 17 to use the --paper token so it reads on the off-white background.

export default function Card({ className = "", children }) {
  return (
    <div className={`rounded-2xl border border-black/10 bg-paper p-4 dark:border-white/15 dark:bg-paper ${className}`}>
      {children}
    </div>
  );
}
