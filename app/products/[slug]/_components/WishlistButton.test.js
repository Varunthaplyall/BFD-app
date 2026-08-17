import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import WishlistButton from "./WishlistButton.js";

beforeEach(() => {
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ items: [{ productId: "p1" }] }) }));
});

describe("WishlistButton", () => {
  it("adds to wishlist on click when not saved", async () => {
    const { container } = render(<WishlistButton productId="p1" name="Krishna" slug="krishna" image="x" price={100} />);
    const btn = screen.getByRole("button");
    fireEvent.click(btn);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith("/api/wishlist", expect.objectContaining({ method: "POST" })));
  });

  it("removes from wishlist when already saved", async () => {
    global.fetch = vi.fn((url, opts) => {
      if (url === "/api/wishlist" && (!opts || !opts.method)) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ items: [{ productId: "p1" }] }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ items: [] }) });
    });
    render(<WishlistButton productId="p1" name="Krishna" slug="krishna" image="x" price={100} />);
    const btn = await waitFor(() => screen.getByRole("button"));
    fireEvent.click(btn);
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith("/api/wishlist", expect.objectContaining({ method: "DELETE" }))
    );
  });
});
