// components/icons.js
// Small custom line-icon set (design-build plan §3.4) with slightly rounded
// terminals — used for recurring concepts rather than a stock icon library.
// Each icon is a presentational SVG; pass className for sizing/color.

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export function MaskIcon({ className = "h-6 w-6" }) {
  return (
    <svg {...base} className={className}>
      <path d="M4 8c0-3 3.5-5 8-5s8 2 8 5v6c0 3-3.5 5-8 5s-8-2-8-5V8z" />
      <path d="M8 11h.01M16 11h.01" />
    </svg>
  );
}

export function CalendarRibbonIcon({ className = "h-6 w-6" }) {
  return (
    <svg {...base} className={className}>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 9h16M8 3v4M16 3v4M9 14l2 2 4-4" />
    </svg>
  );
}

export function PriceTagIcon({ className = "h-6 w-6" }) {
  return (
    <svg {...base} className={className}>
      <path d="M4 12l7-7h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7" />
      <circle cx="9" cy="15" r="1.4" />
    </svg>
  );
}

export function SparkleIcon({ className = "h-6 w-6" }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M18 18l-3-3" />
    </svg>
  );
}

export function HeartIcon({ className = "h-6 w-6", filled = false }) {
  return (
    <svg {...base} fill={filled ? "currentColor" : "none"} className={className}>
      <path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-2 5 5 0 0 1 9 2c-2 4.5-9 9-9 9z" />
    </svg>
  );
}
