import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import VariantSelector from "./VariantSelector.js";

const { addItemMock } = vi.hoisted(() => ({ addItemMock: vi.fn() }));
vi.mock("@/components/CartProvider.js", () => ({ useCart: () => ({ addItem: addItemMock }) }));

const product = {
  name: "Tee",
  sizes: ["M", "L"],
  colors: ["black", "white"],
  variants: [
    { size: "M", color: "black", stock: 3 },
    { size: "M", color: "white", stock: 0 },
    { size: "L", color: "black", stock: 10 },
    { size: "L", color: "white", stock: 8 },
  ],
};

describe("VariantSelector", () => {
  it("keeps Add to Cart disabled until a variant is selected", () => {
    render(<VariantSelector product={product} />);
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
  });

  it("enables Add to Cart once an in-stock variant is selected", async () => {
    const user = userEvent.setup();
    render(<VariantSelector product={product} />);
    await user.click(screen.getByRole("button", { name: "M" }));
    await user.click(screen.getByRole("button", { name: "black" }));
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeEnabled();
  });

  it("shows the selected variant stock label", async () => {
    const user = userEvent.setup();
    render(<VariantSelector product={product} />);
    await user.click(screen.getByRole("button", { name: "M" }));
    await user.click(screen.getByRole("button", { name: "black" }));
    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
  });

  it("marks an out-of-stock combination as unavailable (disabled)", async () => {
    const user = userEvent.setup();
    render(<VariantSelector product={product} />);
    // Colors are enabled until a size narrows the combos.
    expect(screen.getByRole("button", { name: "white" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "M" }));
    // M/white has stock 0, so it must be disabled per the design ("out-of-stock
    // combos disabled"), not selectable.
    expect(screen.getByRole("button", { name: "white" })).toBeDisabled();
    // A selectable combo still shows its stock label.
    await user.click(screen.getByRole("button", { name: "black" }));
    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
  });
});
