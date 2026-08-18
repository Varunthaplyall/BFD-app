import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CouponField from "./CouponField.js";
import { ToastProvider } from "@/components/ToastProvider.js";

beforeEach(() => {
  global.fetch = vi.fn(() =>
    Promise.resolve({ ok: true, json: () => Promise.resolve({ code: "X10", applicable: true, discount: 100, type: "percentage", value: 10 }) })
  );
});

const renderField = (props) =>
  render(
    <ToastProvider>
      <CouponField subtotal={1000} {...props} />
    </ToastProvider>
  );

describe("CouponField", () => {
  it("calls onApply with the discount when applied", async () => {
    const onApply = vi.fn();
    renderField({ onApply });
    fireEvent.change(screen.getByLabelText(/coupon code/i), { target: { value: "X10" } });
    fireEvent.click(screen.getByRole("button", { name: /apply/i }));
    await waitFor(() => expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ code: "X10", discount: 100 })));
  });

  it("shows an error when the coupon is not found", async () => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({ message: "Coupon not found" }) }));
    renderField({ onApply: vi.fn() });
    fireEvent.change(screen.getByLabelText(/coupon code/i), { target: { value: "NOPE" } });
    fireEvent.click(screen.getByRole("button", { name: /apply/i }));
    await waitFor(() =>
      expect(screen.getByText((_, el) => el?.tagName === "P" && /not found/i.test(el.textContent || ""))).toBeTruthy()
    );
  });
});
