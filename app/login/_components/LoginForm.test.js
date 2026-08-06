import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginForm from "./LoginForm.js";

vi.mock("next-auth/react", () => ({ signIn: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(() => ({ push: vi.fn(), refresh: vi.fn() })),
}));

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs in and routes to the validated callbackUrl", async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockImplementation(() => ({ push, refresh: vi.fn() }));
    signIn.mockResolvedValue({ error: null, ok: true });

    const user = userEvent.setup();
    render(<LoginForm callbackUrl="/account/orders" />);

    await user.type(screen.getByLabelText(/email/i), "asha@example.com");
    await user.type(screen.getByLabelText(/password/i), "longenough");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(signIn).toHaveBeenCalledWith("credentials", expect.objectContaining({ email: "asha@example.com" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/account/orders"));
  });

  it("ignores an external callbackUrl", async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockImplementation(() => ({ push, refresh: vi.fn() }));
    signIn.mockResolvedValue({ error: null, ok: true });

    const user = userEvent.setup();
    render(<LoginForm callbackUrl="https://evil.example.com" />);

    await user.type(screen.getByLabelText(/email/i), "asha@example.com");
    await user.type(screen.getByLabelText(/password/i), "longenough");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/account"));
  });

  it("shows an error when credentials are invalid", async () => {
    signIn.mockResolvedValue({ error: "CredentialsSignin", ok: false });
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), "asha@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrong");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
    expect(signIn).toHaveBeenCalled();
  });
});
