import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SignupForm from "./SignupForm.js";

vi.mock("next-auth/react", () => ({ signIn: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(() => ({ push: vi.fn(), refresh: vi.fn() })),
}));

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

describe("SignupForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs the form, auto-signs-in, and routes to /account", async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockImplementation(() => ({ push, refresh: vi.fn() }));
    global.fetch.mockResolvedValue({ ok: true, status: 201, json: async () => ({ ok: true }) });
    signIn.mockResolvedValue({ error: null, ok: true });

    const user = userEvent.setup();
    render(<SignupForm />);

    await user.type(screen.getByLabelText(/name/i), "Asha");
    await user.type(screen.getByLabelText(/email/i), "asha@example.com");
    await user.type(screen.getByLabelText(/password/i), "longenough");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith("/api/auth/signup", expect.anything()));
    expect(signIn).toHaveBeenCalledWith("credentials", expect.objectContaining({ email: "asha@example.com" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/account"));
  });

  it("shows a validation error and does not submit", async () => {
    const user = userEvent.setup();
    render(<SignupForm />);

    await user.type(screen.getByLabelText(/email/i), "not-an-email");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
