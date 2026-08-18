"use client";

import { useEffect } from "react";

// Drawer / BottomSheet (design-build plan §11). Slides in from the right (desktop
// nav drawer) or bottom (mobile filter sheet). Closes on Escape and backdrop click.
// Children receive `onClose` via render-prop so callers can wire their own triggers.

export default function Drawer({ open, onClose, side = "right", title, children, labelledBy }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const panelPos =
    side === "bottom"
      ? "inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl"
      : "inset-y-0 right-0 w-full max-w-sm";

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title} aria-labelledby={labelledBy}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 motion-safe:animate-[toast-in_0.15s_ease-out]"
      />
      <div
        className={`absolute ${panelPos} overflow-y-auto bg-paper p-5 shadow-xl motion-safe:${
          side === "bottom" ? "animate-[sheet-in_0.2s_ease-out]" : "animate-[drawer-in_0.2s_ease-out]"
        } dark:bg-paper`}
      >
        <div className="mb-4 flex items-center justify-between">
          {title && (
            <h2 id={labelledBy} className="text-lg font-semibold">
              {title}
            </h2>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-full px-2 py-1 text-sm text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
