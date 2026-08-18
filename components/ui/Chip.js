// components/ui/Chip.js
// Selectable / static filter chip (design-build plan §6.1, §11). For multi-select
// filters (mode, occasion, character, gender, age) and tag pills. When `selected`
// is true it uses the brand fill; otherwise a neutral outline. Pass `as="button"`
// for interactive chips or omit for a static label.

const BASE =
  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium transition-colors";

export default function Chip({
  selected = false,
  className = "",
  children,
  as: As = "button",
  ...props
}) {
  const tone = selected
    ? "bg-brand text-brand-foreground"
    : "border border-black/15 text-foreground hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10";
  return (
    <As className={`${BASE} ${tone} ${className}`} aria-pressed={As === "button" ? selected : undefined} {...props}>
      {children}
    </As>
  );
}
