import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminCoupons from "./AdminCoupons.js";

beforeEach(() => {
  global.fetch = vi.fn((url, opts) => {
    if (url.includes("/api/admin/coupons") && (!opts || !opts.method)) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ coupons: [{ _id: "c1", code: "DIWALI10", type: "percentage", value: 10, active: true }] }) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ couponId: "c2" }) });
  });
});

describe("AdminCoupons", () => {
  it("lists existing coupons", async () => {
    render(<AdminCoupons />);
    await waitFor(() => expect(screen.getByText("DIWALI10")).toBeTruthy());
  });

  it("creates a new coupon via the form", async () => {
    render(<AdminCoupons />);
    await waitFor(() => screen.getByLabelText(/code/i));
    fireEvent.change(screen.getByLabelText(/^code$/i), { target: { value: "NEW20" } });
    fireEvent.change(screen.getByLabelText(/value/i), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: /create coupon/i }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/admin/coupons",
        expect.objectContaining({ method: "POST", body: expect.stringContaining("NEW20") })
      )
    );
  });
});
