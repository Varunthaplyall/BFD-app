import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminReviews from "./AdminReviews.js";

const REVIEWS = [
  { _id: "r1", product: "p1", rating: 5, title: "Great", status: "Pending" },
  { _id: "r2", product: "p2", rating: 3, title: "Ok", status: "Pending" },
];

beforeEach(() => {
  global.fetch = vi.fn((url, opts) => {
    if (url.includes("/api/admin/reviews") && (!opts || !opts.method)) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ reviews: REVIEWS }) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ status: "Approved", reviewId: "r1" }) });
  });
});

describe("AdminReviews", () => {
  it("lists pending reviews", async () => {
    render(<AdminReviews />);
    await waitFor(() => expect(screen.getByText("Great")).toBeTruthy());
    expect(screen.getByText("Ok")).toBeTruthy();
  });

  it("approves a review via PATCH", async () => {
    render(<AdminReviews />);
    const approveBtns = await waitFor(() => screen.getAllByRole("button", { name: /approve/i }));
    fireEvent.click(approveBtns[0]);
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/admin/reviews/r1",
        expect.objectContaining({ method: "PATCH", body: expect.stringContaining("Approved") })
      )
    );
  });
});
