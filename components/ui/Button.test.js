import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Button from "./Button.js";

describe("Button", () => {
  it("renders children and defaults to primary", () => {
    render(<Button>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn).toBeTruthy();
    expect(btn.className).toContain("bg-brand");
  });

  it("applies the secondary variant", () => {
    render(<Button variant="secondary">Cancel</Button>);
    const btn = screen.getByRole("button", { name: "Cancel" });
    expect(btn.className).toContain("border");
  });

  it("is disabled when disabled prop set", () => {
    render(<Button disabled>Go</Button>);
    expect(screen.getByRole("button", { name: "Go" }).disabled).toBe(true);
  });
});
