import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Header from "./Header.js";
import { SITE_NAME } from "../lib/site.js";

describe("Header", () => {
  it("links the site name home and exposes a Shop link", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: SITE_NAME })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /shop/i })).toHaveAttribute("href", "/products");
  });
});
