import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Header from "./Header.js";
import { SITE_NAME, OCCASIONS, CHARACTER_TYPES } from "../lib/site.js";

vi.mock("./CartLink.js", () => ({ default: () => null }));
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

  it("exposes a Shop nav entry and a Login link when signed out", () => {
    render(<Header session={null} {...baseProps} />);
    expect(screen.getByRole("button", { name: /shop/i })).toBeInTheDocument();
  });

  it("exposes an Occasions nav entry", () => {
    render(<Header session={null} {...baseProps} />);
    expect(screen.getByRole("button", { name: /occasions/i })).toBeInTheDocument();
  });

  it("shows a Login link when signed out", () => {
    render(<Header session={null} {...baseProps} />);
    expect(screen.getByRole("link", { name: /login/i })).toHaveAttribute("href", "/login");
  });

  it("shows an Account menu (avatar) when signed in, not a bare username", () => {
    render(<Header session={{ user: { name: "Asha", email: "asha@example.com" } }} {...baseProps} />);
    expect(screen.getByRole("button", { name: /account menu/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Asha" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /login/i })).not.toBeInTheDocument();
  });

  it("offers a Store dashboard link for admin users (in the account menu)", () => {
    render(
      <Header session={{ user: { name: "Asha", role: "admin", email: "a@b.com" } }} {...baseProps} />
    );
    // Label only appears once the account menu is opened.
    const trigger = screen.getByRole("button", { name: /account menu/i });
    fireEvent.click(trigger);
    expect(screen.getByRole("link", { name: /control center/i })).toHaveAttribute("href", "/admin");
  });
});
