import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { ToastProvider, useToast } from "./ToastProvider.js";

function Harness() {
  const { toast, dismiss } = useToast();
  return (
    <div>
      <button onClick={() => toast("Added to cart", { tone: "success" })}>add</button>
      <button onClick={() => toast("Something broke", { tone: "error" })}>err</button>
      <button onClick={() => dismiss(1)}>dismiss</button>
    </div>
  );
}

describe("ToastProvider", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("renders a success toast on demand and is dismissed by click", () => {
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    fireEvent.click(screen.getByText("add"));
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Added to cart");

    fireEvent.click(status);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("auto-dismisses after the duration", () => {
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    fireEvent.click(screen.getByText("add"));
    expect(screen.getByRole("status")).toBeTruthy();
    act(() => vi.advanceTimersByTime(2500));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("throws if useToast is used outside the provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Harness />)).toThrow(/useToast must be used within/);
    spy.mockRestore();
  });
});
