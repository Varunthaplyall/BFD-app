import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ProductCard from "./ProductCard.js";

const base = {
  id: "1", name: "Classic Tee", slug: "classic-tee", price: 799,
  images: ["/placeholders/p1.svg"], variants: [{ size: "M", color: "black", stock: 5 }],
  fulfillment: { sale: true, rental: false },
};

describe("ProductCard", () => {
  it("renders name, formatted buy price, and a link to the detail page", () => {
    render(<ProductCard product={base} />);
    expect(screen.getByText("Classic Tee")).toBeInTheDocument();
    expect(screen.getByText("₹799")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/products/classic-tee");
  });

  it("shows a struck-through compareAtPrice when present", () => {
    render(<ProductCard product={{ ...base, compareAtPrice: 999 }} />);
    expect(screen.getByText("₹999")).toBeInTheDocument();
  });

  it("shows dual buy + rent pricing when both modes are available", () => {
    render(
      <ProductCard
        product={{ ...base, fulfillment: { sale: true, rental: true }, rentalPricePerDay: 199 }}
      />
    );
    expect(screen.getByText("₹799")).toBeInTheDocument();
    expect(screen.getByText("₹199/day")).toBeInTheDocument();
    expect(screen.getByText(/buy · rent/i)).toBeInTheDocument();
  });

  it("shows an out-of-stock badge when all variants are zero", () => {
    render(<ProductCard product={{ ...base, variants: [{ size: "M", color: "black", stock: 0 }] }} />);
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
  });
});
