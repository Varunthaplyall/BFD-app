import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Header from "./Header.js";
import { SITE_NAME, OCCASIONS, CHARACTER_TYPES } from "../lib/site.js";

vi.mock("./CartLink.js", () => ({ default: () => null }));
vi.mock("./MegaMenu.js", () => ({ default: () => <div data-testid="mega" /> }));
vi.mock("./SearchBox.js", () => ({ default: () => <div data-testid="search" /> }));

const baseProps = {
  categories: [],
  occasions: OCCASIONS,
  characters: CHARACTER_TYPES,
  searchSuggestions: [],
};

describe("Header", () => {
  it("links the site name home", () => {
    render(<Header session={null} {...baseProps} />);
    expect(screen.getByRole("link", { name: SITE_NAME })).toHaveAttribute("href", "/");
  });

  it("exposes a Shop all link and mega menu", () => {
    render(<Header session={null} {...baseProps} />);
    expect(screen.getByRole("link", { name: /shop all/i })).toHaveAttribute("href", "/products");
    expect(screen.getByTestId("mega")).toBeTruthy();
  });

  it("shows a Login link when signed out", () => {
    render(<Header session={null} {...baseProps} />);
    expect(screen.getByRole("link", { name: /login/i })).toHaveAttribute("href", "/login");
  });

  it("shows an Account link when signed in", () => {
    render(<Header session={{ user: { name: "Asha", email: "asha@example.com" } }} {...baseProps} />);
    expect(screen.getByRole("link", { name: "Asha" })).toHaveAttribute("href", "/account");
    expect(screen.queryByRole("link", { name: /login/i })).not.toBeInTheDocument();
  });

  it("offers an Admin link for admin users", () => {
    render(
      <Header session={{ user: { name: "Asha", role: "admin", email: "a@b.com" } }} {...baseProps} />
    );
    expect(screen.getByRole("link", { name: /admin/i })).toHaveAttribute("href", "/admin");
  });
});
