import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Badge from "./Badge.js";

describe("Badge", () => {
  it("renders its content", () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("applies tone classes", () => {
    render(<Badge tone="success">Active</Badge>);
    expect(screen.getByText("Active").className).toContain("green");
  });
});
