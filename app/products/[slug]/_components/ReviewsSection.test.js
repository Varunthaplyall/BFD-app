import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ReviewsSection from "./ReviewsSection.js";

beforeEach(() => {
  global.fetch = vi.fn((url, opts) => {
    if (url.includes("/api/reviews") && (!opts || !opts.method)) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ reviews: [{ _id: "r1", rating: 5, title: "Great", body: "Loved" }] }),
      });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ reviewId: "new" }) });
  });
});

describe("ReviewsSection", () => {
  it("loads and shows approved reviews", async () => {
    render(<ReviewsSection productId="p1" />);
    await waitFor(() => expect(screen.getByText("Great")).toBeTruthy());
  });

  it("lets a logged-in user submit a review", async () => {
    render(<ReviewsSection productId="p1" />);
    await waitFor(() => screen.getByLabelText(/rating/i));
    fireEvent.change(screen.getByLabelText(/rating/i), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: "Nice" } });
    fireEvent.click(screen.getByRole("button", { name: /submit review/i }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/reviews",
        expect.objectContaining({ method: "POST", body: expect.stringContaining("\"rating\":4") })
      )
    );
  });
});
