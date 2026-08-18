import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import RentalPanel from "./RentalPanel.js";
import { CartProvider } from "@/components/CartProvider.js";
import { ToastProvider } from "@/components/ToastProvider.js";

const PRODUCT = {
  id: "64f0000000000000000000a1",
  slug: "krishna-costume",
  name: "Krishna Costume",
  rentalPricePerDay: 100,
  securityDeposit: 500,
  variants: [{ _id: "vid1", size: "M", color: "blue", rentalStock: 3 }],
};

const renderPanel = (props) =>
  render(
    <CartProvider>
      <ToastProvider>
        <RentalPanel product={PRODUCT} variantId="vid1" {...props} />
      </ToastProvider>
    </CartProvider>
  );

beforeEach(() => {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ available: 3, reservedQty: 0, rentalStock: 3 }),
    })
  );
});

describe("RentalPanel", () => {
  it("shows the per-day price and deposit", () => {
    const { container } = renderPanel();
    expect(container.textContent).toMatch(/₹100\/day/i);
    expect(container.textContent).toMatch(/₹500 refundable deposit/i);
  });

  it("fetches availability for the selected window and shows remaining units", async () => {
    renderPanel();
    const start = screen.getByLabelText(/start date/i);
    const ret = screen.getByLabelText(/return date/i);
    fireEvent.change(start, { target: { value: "2026-10-01" } });
    fireEvent.change(ret, { target: { value: "2026-10-03" } });
    await waitFor(() => expect(screen.getByText(/3 available/i)).toBeTruthy());
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/rentals/availability")
    );
  });

  it("disables add when no units are available", async () => {
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ available: 0, reservedQty: 3, rentalStock: 3 }),
      })
    );
    renderPanel();
    const start = screen.getByLabelText(/start date/i);
    const ret = screen.getByLabelText(/return date/i);
    fireEvent.change(start, { target: { value: "2026-10-01" } });
    fireEvent.change(ret, { target: { value: "2026-10-03" } });
    const btn = await waitFor(() => screen.getByRole("button", { name: /add to cart/i }));
    expect(btn.disabled).toBe(true);
  });

  it("calls onAdd with a rent-mode item when units are available", async () => {
    const onAdd = vi.fn();
    renderPanel({ onAdd });
    const start = screen.getByLabelText(/start date/i);
    const ret = screen.getByLabelText(/return date/i);
    fireEvent.change(start, { target: { value: "2026-10-01" } });
    fireEvent.change(ret, { target: { value: "2026-10-03" } });
    const btn = await waitFor(() => screen.getByRole("button", { name: /add to cart/i }));
    fireEvent.click(btn);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ mode: "rent", startDate: "2026-10-01", returnDate: "2026-10-03", deposit: 500 })
    );
  });
});
