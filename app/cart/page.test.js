import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CartPage from "./page.js";
import { CartProvider } from "@/components/CartProvider.js";
import { ToastProvider } from "@/components/ToastProvider.js";

const items = [
  { productId: "64f000000000000000000001", slug: "classic-cotton-tee", name: "Classic Cotton Tee", price: 799, image: "/placeholders/p1.svg", size: "M", color: "black", qty: 2, stock: 5 },
  { productId: "64f000000000000000000002", slug: "slim-fit-jeans", name: "Slim Fit Jeans", price: 2499, image: "/placeholders/p2.svg", size: "30", color: "blue", qty: 1, stock: 10 },
];

const renderCart = () =>
  render(
    <CartProvider>
      <ToastProvider>
        <CartPage />
      </ToastProvider>
    </CartProvider>
  );

describe("CartPage", () => {
  beforeEach(() => localStorage.clear());

  it("renders an empty state when the cart is empty", async () => {
    renderCart();
    expect(await screen.findByText(/your cart is empty/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /shop costumes/i })).toHaveAttribute("href", "/products");
  });

  it("lists cart items with quantities and subtotal", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    renderCart();
    expect(await screen.findByText("Classic Cotton Tee")).toBeInTheDocument();
    expect(screen.getByText("Slim Fit Jeans")).toBeInTheDocument();
    expect(screen.getByText("M / black")).toBeInTheDocument();
    // Subtotal: 799*2 + 2499 = 4097. The Items line reads "Items: ₹4,097" (split across a
    // mono span), so match the leaf <p> that starts with "Items:".
    const itemsLine = screen.getByText((_, el) => {
      if (el?.tagName !== "P") return false;
      return (el.textContent || "").startsWith("Items:") && (el.textContent || "").includes("4,097");
    });
    expect(itemsLine).toBeInTheDocument();
  });

  it("increases and decreases a quantity", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    const user = userEvent.setup();
    renderCart();
    await screen.findByText("Classic Cotton Tee");
    const firstRow = screen.getByText("Classic Cotton Tee").closest("li");
    await user.click(within(firstRow).getByRole("button", { name: /increase quantity/i }));
    expect(within(firstRow).getByText("3")).toBeInTheDocument();
    await user.click(within(firstRow).getByRole("button", { name: /decrease quantity/i }));
    expect(within(firstRow).getByText("2")).toBeInTheDocument();
  });

  it("removes an item", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    const user = userEvent.setup();
    renderCart();
    await screen.findByText("Classic Cotton Tee");
    const firstRow = screen.getByText("Classic Cotton Tee").closest("li");
    await user.click(within(firstRow).getByRole("button", { name: /remove/i }));
    await waitFor(() => expect(screen.queryByText("Classic Cotton Tee")).not.toBeInTheDocument());
    expect(screen.getByText("Slim Fit Jeans")).toBeInTheDocument();
  });

  it("links to checkout", async () => {
    localStorage.setItem("bfd-cart", JSON.stringify(items));
    renderCart();
    await screen.findByText("Classic Cotton Tee");
    expect(screen.getByRole("link", { name: /proceed to checkout/i })).toHaveAttribute("href", "/checkout");
  });
});