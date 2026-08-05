import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Pagination from "./Pagination.js";

describe("Pagination", () => {
  it("renders nothing when there is a single page", () => {
    const { container } = render(<Pagination current={{ sort: "newest", page: 1 }} totalPages={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("builds page links that preserve filters and set the page", () => {
    render(<Pagination current={{ category: "shirts", sort: "price-asc", page: 1 }} totalPages={3} />);
    const page2 = screen.getByRole("link", { name: "2" });
    expect(page2).toHaveAttribute("href", "/products?category=shirts&sort=price-asc&page=2");
  });
});
