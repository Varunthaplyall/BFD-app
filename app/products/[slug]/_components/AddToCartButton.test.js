import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AddToCartButton from "./AddToCartButton.js";
import { ToastProvider } from "@/components/ToastProvider.js";

const addItemMock = vi.fn();
vi.mock("@/components/CartProvider.js", () => ({ useCart: () => ({ addItem: addItemMock }) }));

const product = { id: "1", name: "Krishna", slug: "krishna", price: 999, images: ["x"], variants: [{ size: "M", color: "black", stock: 5 }] };

const renderBtn = (props) =>
  render(
    <ToastProvider>
      <AddToCartButton product={product} {...props} />
    </ToastProvider>
  );

describe("AddToCartButton", () => {
  beforeEach(() => addItemMock.mockClear());

  it("is disabled until a size and color are selected", () => {
    renderBtn({ size: null, color: null });
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
  });

  it("respects an explicit disabled prop", () => {
    renderBtn({ size: "M", color: "black", disabled: true });
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
  });

  it("adds the selected variant to the cart", async () => {
    renderBtn({ size: "M", color: "black" });
    await userEvent.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(addItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ size: "M", color: "black", price: 999, qty: 1 })
    );
  });

  it("shows an added confirmation after clicking", async () => {
    renderBtn({ size: "M", color: "black" });
    const btn = screen.getByRole("button", { name: /add to cart/i });
    await userEvent.click(btn);
    expect(await screen.findByRole("button", { name: /added/i })).toBeTruthy();
  });
});
