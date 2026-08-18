import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Button from "./Button.js";

describe("Button", () => {
  it("renders children and defaults to primary (brand fill)", () => {
    render(<Button>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn).toBeTruthy();
    expect(btn.className).toContain("bg-brand");
  });

  it("applies the cta (marigold) variant", () => {
    render(<Button variant="cta">Add to Cart</Button>);
    expect(screen.getByRole("button", { name: "Add to Cart" }).className).toContain("bg-marigold");
  });

  it("applies the rent (stage-green) variant", () => {
    render(<Button variant="rent">Reserve</Button>);
    expect(screen.getByRole("button", { name: "Reserve" }).className).toContain("bg-stage-green");
  });

  it("is disabled when disabled prop set", () => {
    render(<Button disabled>Go</Button>);
    expect(screen.getByRole("button", { name: "Go" }).disabled).toBe(true);
  });

  it("renders as a child element via `as` while keeping styling", () => {
    const { container } = render(
      <Button as="a" href="/products">
        Shop
      </Button>
    );
    const el = container.firstChild;
    expect(el.tagName).toBe("A");
    expect(el.getAttribute("href")).toBe("/products");
    expect(el.className).toContain("bg-brand");
  });
});
