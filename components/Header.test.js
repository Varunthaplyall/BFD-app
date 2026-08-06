import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Header from "./Header.js";
import { SITE_NAME } from "../lib/site.js";

describe("Header", () => {
  it("links the site name home and exposes a Shop link", () => {
    render(<Header session={null} />);
    expect(screen.getByRole("link", { name: SITE_NAME })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /shop/i })).toHaveAttribute("href", "/products");
  });

  it("shows a Login link when signed out", () => {
    render(<Header session={null} />);
    expect(screen.getByRole("link", { name: /login/i })).toHaveAttribute("href", "/login");
  });

  it("shows an Account link when signed in", () => {
    render(<Header session={{ user: { name: "Asha", email: "asha@example.com" } }} />);
    expect(screen.getByRole("link", { name: /account/i })).toHaveAttribute("href", "/account");
    expect(screen.queryByRole("link", { name: /login/i })).not.toBeInTheDocument();
  });
});
