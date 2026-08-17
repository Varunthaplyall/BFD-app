import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import AdminRentalCalendar from "./AdminRentalCalendar.js";

const RES = [
  { _id: "r1", startDate: "2026-10-05T00:00:00.000Z", returnDate: "2026-10-08T00:00:00.000Z", status: "Confirmed", items: [{ name: "Krishna" }] },
];

beforeEach(() => {
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ reservations: RES }) }));
});

describe("AdminRentalCalendar", () => {
  it("loads reservations for the selected month", async () => {
    render(<AdminRentalCalendar />);
    await waitFor(() => expect(screen.getByText(/Krishna/)).toBeTruthy());
    expect(screen.getByText(/Confirmed/)).toBeTruthy();
  });
});
