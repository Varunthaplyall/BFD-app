// lib/cart/storage.js
const STORAGE_KEY = "bfd-cart";

export function loadCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Corrupt JSON, private-mode storage, or a blocked read: fall back to empty.
    return [];
  }
}

export function saveCart(cart) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Storage full or blocked; the cart simply won't persist this write.
  }
}