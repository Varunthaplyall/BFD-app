import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import CartLink from "./CartLink.js";
import { CartProvider } from "./CartProvider.js";

describe("CartLink", () => {
  beforeEach(() => localStorage.clear());

  it("links to /cart with no count when the cart is empty", async () => {
    render(
      <CartProvider>
        <CartLink />
      </CartProvider>
    );
    await waitFor(() => {
      expect(screen.getByRole("link", { name: /^cart$/i })).toHaveAttribute("href", "/cart");
    });
  });

  it("shows the item count from storage", async () => {
    localStorage.setItem(
      "bfd-cart",
      JSON.stringify([
        { productId: "p1", slug: "a", name: "A", price: 100, image: "/p1.svg", size: "M", color: "black", qty: 2, stock: 5 },
      ])
    );
    render(
      <CartProvider>
        <CartLink />
      </CartProvider>
    );
    await waitFor(() => {
      const link = screen.getByRole("link", { name: /cart/i });
      expect(link).toHaveAttribute("href", "/cart");
      expect(link).toHaveTextContent(/cart.*2/i);
    });
  });
});