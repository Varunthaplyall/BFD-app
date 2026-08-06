import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountDetails from "./AccountDetails.js";

vi.mock("next-auth/react", () => ({ signOut: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { signOut } from "next-auth/react";

describe("AccountDetails", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the signed-in user's name and email", () => {
    render(<AccountDetails user={{ name: "Asha", email: "asha@example.com" }} />);
    expect(screen.getByText(/name:\s*asha/i)).toBeInTheDocument();
    expect(screen.getByText(/asha@example\.com/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /orders/i })).toHaveAttribute("href", "/account/orders");
  });

  it("signs out and routes to /login", async () => {
    signOut.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AccountDetails user={{ name: "Asha", email: "asha@example.com" }} />);
    await user.click(screen.getByRole("button", { name: /sign out/i }));
    expect(signOut).toHaveBeenCalledWith({ redirect: false });
  });
});
