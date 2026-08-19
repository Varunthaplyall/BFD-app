// components/ui/Button.js
// Shared button primitive (Phase 16), re-skinned in the cheerful redesign to the
// warm cream/coral/sky/mint palette. Keeps brand styling consistent across
// storefront + admin. Forwards native props (onClick, type, disabled). Use `as`
// to render as a child element (e.g. a next/link) while keeping the button styling.
//
// Variant map (cheerful redesign):
//   primary  — Coral: the brand fill for primary actions ("Add to cart", "Reserve")
//   cta      — Coral (legacy name, same look): highest-impact CTA ("Shop the catalog")
//   rent     — Mint: rental confirmations / "available" affirmative actions
//   secondary— outline: low-emphasis actions, coral-tinted border
//   danger   — red outline: destructive actions

const VARIANTS = {
  primary: "bg-brand text-brand-foreground hover:opacity-90",
  cta: "bg-marigold text-ink hover:opacity-90",
  rent: "bg-stage-green text-white hover:opacity-90",
  secondary: "border border-coral/40 text-ink hover:bg-coral/5",
  danger: "border border-red-500 text-red-600 hover:bg-red-50",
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
