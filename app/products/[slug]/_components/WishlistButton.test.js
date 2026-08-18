import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import WishlistButton from "./WishlistButton.js";
import { ToastProvider } from "@/components/ToastProvider.js";

describe("WishlistButton", () => {
  beforeEach(() => {
    global.fetch = vi.fn(() =>
      Promise.resolve({ ok: true, json: () => Promise.resolve({ items: [] }) })
    );
  });

  it("adds to wishlist on click when not saved", async () => {
    render(
      <ToastProvider>
        <WishlistButton productId="p1" name="Krishna" slug="krishna" image="x" price={100} />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: /add to wishlist/i }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/wishlist",
        expect.objectContaining({ method: "POST" })
      )
    );
  });

  it("removes from wishlist when already saved", async () => {
    global.fetch = vi.fn((url, opts) => {
      if (url === "/api/wishlist" && (!opts || !opts.method)) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ items: [{ productId: "p1" }] }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    render(
      <ToastProvider>
        <WishlistButton productId="p1" name="Krishna" slug="krishna" image="x" price={100} />
      </ToastProvider>
    );
    await waitFor(() => expect(screen.getByRole("button", { name: /remove from wishlist/i })).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: /remove from wishlist/i }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/wishlist",
        expect.objectContaining({ method: "DELETE" })
      )
    );
  });
});
