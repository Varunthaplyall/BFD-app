"use client";

import { createContext, useContext, useState, useCallback, useRef } from "react";

// ToastProvider (design-build plan §11/§12): lightweight, dependency-free
// feedback system. Wrap the app (inside CartProvider) and call useToast().
// Toasts slide in from the bottom on mobile, top-right on desktop, auto-dismiss,
// and respect prefers-reduced-motion (handled via the `motion-safe` utility).

const ToastContext = createContext(null);

let idSeq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timers.current[id]) {
      clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
  }, []);

  const toast = useCallback(
    (message, { tone = "default", duration = 2500 } = {}) => {
      const id = ++idSeq;
      setToasts((prev) => [...prev, { id, message, tone }]);
      timers.current[id] = setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:bottom-auto sm:right-4 sm:top-4 sm:items-end sm:p-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto w-full max-w-xs rounded-xl border px-4 py-3 text-sm shadow-lg motion-safe:animate-[toast-in_0.2s_ease-out] ${
              t.tone === "success"
                ? "border-stage-green/40 bg-stage-green/10 text-stage-green dark:bg-stage-green/20"
                : t.tone === "error"
                  ? "border-red-400/40 bg-red-50 text-red-700 dark:bg-red-950"
                  : "border-black/10 bg-paper text-foreground dark:border-white/15"
            }`}
            onClick={() => dismiss(t.id)}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
