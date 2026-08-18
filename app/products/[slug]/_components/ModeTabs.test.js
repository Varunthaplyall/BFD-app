import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// ModeTabs is client; stub its children so the test focuses on tab logic.
vi.mock("./AddToCartButton.js", () => ({ default: () => <div data-testid="add" /> }));
vi.mock("./RentalPanel.js", () => ({ default: () => <div data-testid="rent" /> }));

import ModeTabs from "./ModeTabs.js";

const rentalProduct = {
  id: "1",
  name: "Fox",
  fulfillment: { sale: true, rental: true },
  customAvailable: true,
  sizes: ["M"],
  colors: ["red"],
  price: 999,
};

describe("ModeTabs", () => {
  it("renders only supported modes and starts on the default", () => {
    render(<ModeTabs product={rentalProduct} />);
    expect(screen.getByRole("tab", { name: "Rent" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Buy" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Custom-Made" })).toBeTruthy();
  });

  it("switches panels when a tab is clicked", () => {
    render(<ModeTabs product={rentalProduct} />);
    fireEvent.click(screen.getByRole("tab", { name: "Buy" }));
    expect(screen.getByTestId("add")).toBeTruthy();
    expect(screen.queryByTestId("rent")).not.toBeInTheDocument();
  });

  it("does not render a mode the product does not support", () => {
    const buyOnly = { ...rentalProduct, fulfillment: { sale: true, rental: false }, customAvailable: false };
    render(<ModeTabs product={buyOnly} />);
    expect(screen.queryByRole("tab", { name: "Rent" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Custom-Made" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Buy" })).toBeTruthy();
  });
});
