import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CustomRequestForm from "./CustomRequestForm.js";

const renderForm = (props = {}) =>
  render(<CustomRequestForm {...props} />);

beforeEach(() => {
  global.fetch = vi.fn(() =>
    Promise.resolve({ ok: true, json: () => Promise.resolve({ requestId: "req1" }) })
  );
});

describe("CustomRequestForm", () => {
  it("renders the core fields", () => {
    renderForm();
    expect(screen.getByLabelText(/character \/ costume name/i)).toBeTruthy();
    expect(screen.getByLabelText(/event type/i)).toBeTruthy();
    expect(screen.getByLabelText(/quantity/i)).toBeTruthy();
  });

  it("blocks submit until required fields are filled", async () => {
    const { container } = renderForm();
    const btn = screen.getByRole("button", { name: /submit request/i });
    fireEvent.click(btn);
    await waitFor(() => expect(container.textContent).toMatch(/characterName is required/i));
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("submits a valid request and shows success", async () => {
    const onSuccess = vi.fn();
    renderForm({ onSuccess });
    fireEvent.change(screen.getByLabelText(/character \/ costume name/i), { target: { value: "Krishna" } });
    fireEvent.change(screen.getByLabelText(/event type/i), { target: { value: "school" } });
    fireEvent.change(screen.getByLabelText(/quantity/i), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: /submit request/i }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(onSuccess).toHaveBeenCalledWith("req1");
    expect(screen.getByText(/request submitted/i)).toBeTruthy();
  });
});
