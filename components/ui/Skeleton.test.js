import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import Skeleton from "./Skeleton.js";

describe("Skeleton", () => {
  it("renders a pulsing placeholder that is hidden from a11y tree", () => {
    const { container } = render(<Skeleton className="h-40 w-full" />);
    const el = container.firstChild;
    expect(el.className).toContain("animate-pulse");
    expect(el.getAttribute("aria-hidden")).toBe("true");
  });
});
