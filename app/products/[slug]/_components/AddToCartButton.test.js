import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AddToCartButton from "./AddToCartButton.js";

const { addItemMock } = vi.hoisted(() => ({ addItemMock: vi.fn() }));
vi.mock("@/components/CartProvider.js", () => ({ useCart: () => ({ addItem: addItemMock }) }));

const product = {
  id: "64f000000000000000000001",
  slug: "classic-cotton-tee",
  name: "Classic Cotton Tee",
  price: 799,
  images: ["/placeholders/p1.svg"],
  variants: [{ size: "M", color: "black", stock: 5 }],
};

describe("AddToCartButton", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is disabled until a size and color are selected", () => {
    render(<AddToCartButton product={product} size={null} color={null} />);
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
  });

  it("respects an explicit disabled prop", () => {
    render(<AddToCartButton product={product} size="M" color="black" disabled />);
    expect(screen.getByRole("button", { name: /add to cart/i })).toBeDisabled();
  });

  it("adds the selected variant to the cart", async () => {
    const user = userEvent.setup();
    render(<AddToCartButton product={product} size="M" color="black" />);
    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(addItemMock).toHaveBeenCalledWith({
      productId: "64f000000000000000000001",
      slug: "classic-cotton-tee",
      name: "Classic Cotton Tee",
      price: 799,
      image: "/placeholders/p1.svg",
      size: "M",
      color: "black",
      qty: 1,
      stock: 5,
    });
  });

  it("shows an added confirmation after clicking", async () => {
    const user = userEvent.setup();
    render(<AddToCartButton product={product} size="M" color="black" />);
    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(await screen.findByRole("button", { name: /added/i })).toBeInTheDocument();
  });
});