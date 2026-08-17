// components/ui/Button.js
// Shared button primitive (Phase 16). Keeps the brand styling consistent across
// the storefront and admin. Forwards native props (onClick, type, disabled).

const VARIANTS = {
  primary: "bg-brand text-brand-foreground hover:opacity-90",
  secondary: "border border-black/20 text-foreground hover:bg-black/5 dark:border-white/25 dark:hover:bg-white/10",
  danger: "border border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950",
};

export default function Button({ variant = "primary", className = "", children, ...props }) {
  const base = "inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed";
  return (
    <button className={`${base} ${VARIANTS[variant] || VARIANTS.primary} ${className}`} {...props}>
      {children}
    </button>
  );
}
