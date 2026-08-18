import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Chip from "./Chip.js";

describe("Chip", () => {
  it("renders as a static label by default with its text", () => {
    const { container } = render(<Chip>Diwali</Chip>);
    expect(screen.getByText("Diwali")).toBeTruthy();
    // default element is a button; ensure no selection styling leak
    expect(container.firstChild.className).not.toContain("bg-brand");
  });

  it("applies brand fill + aria-pressed when selected", () => {
    const { container } = render(<Chip selected>Kids</Chip>);
    const el = container.firstChild;
    expect(el.className).toContain("bg-brand");
    expect(el.getAttribute("aria-pressed")).toBe("true");
  });

  it("can render as a non-button element (e.g. a span tag)", () => {
    const { container } = render(<Chip as="span">Trending</Chip>);
    expect(container.firstChild.tagName).toBe("SPAN");
    expect(container.firstChild.getAttribute("aria-pressed")).toBeNull();
  });
});
