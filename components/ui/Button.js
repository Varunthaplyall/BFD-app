// components/ui/Button.js
// Shared button primitive (Phase 16), extended in Phase 17 to the design-build
// palette. Keeps brand styling consistent across storefront + admin. Forwards
// native props (onClick, type, disabled). Use `as` to render as a child element
// (e.g. a next/link) while keeping the button styling.
//
// Variant map (design-build plan §3.1):
//   primary  — Velvet (brand purple): secondary/link-style actions, "Buy" mode
//   cta      — Marigold: the single highest-impact CTA ("Add to Cart", "Reserve")
//   rent     — Stage Green: rental confirmations / "available" affirmative actions
//   secondary— outline: low-emphasis actions
//   danger   — red outline: destructive actions

const VARIANTS = {
  primary: "bg-brand text-brand-foreground hover:opacity-90",
  cta: "bg-marigold text-ink hover:opacity-90",
  rent: "bg-stage-green text-white hover:opacity-90",
  secondary: "border border-black/20 text-foreground hover:bg-black/5 dark:border-white/25 dark:hover:bg-white/10",
  danger: "border border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950",
};

export default function Button({
  variant = "primary",
  className = "",
  children,
  as: As = "button",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed";
  return (
    <As className={`${base} ${VARIANTS[variant] || VARIANTS.primary} ${className}`} {...props}>
      {children}
    </As>
  );
}
