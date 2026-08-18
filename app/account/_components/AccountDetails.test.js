import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountDetails from "./AccountDetails.js";

vi.mock("next-auth/react", () => ({ signOut: vi.fn() }));

import { signOut } from "next-auth/react";

describe("AccountDetails", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the signed-in user's name and email", () => {
    render(<AccountDetails user={{ name: "Asha", email: "asha@example.com" }} />);
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getAllByText("Asha").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/asha@example\.com/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: /orders/i })).toHaveAttribute("href", "/account/orders");
  });

  it("signs out with a full-page redirect to /login", async () => {
    signOut.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AccountDetails user={{ name: "Asha", email: "asha@example.com" }} />);
    await user.click(screen.getByRole("button", { name: /sign out/i }));
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/login" });
  });
});
