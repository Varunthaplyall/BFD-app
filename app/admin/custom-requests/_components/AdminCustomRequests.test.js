import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminCustomRequests from "./AdminCustomRequests.js";

const REQUESTS = [
  { _id: "r1", characterName: "Krishna", eventType: "school", qty: 1, status: "New" },
  { _id: "r2", characterName: "Ram", eventType: "navratri", qty: 2, status: "Reviewing" },
];

beforeEach(() => {
  global.fetch = vi.fn((url, opts) => {
    if (url.includes("/api/admin/custom-requests") && (!opts || opts.method === undefined)) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ requests: REQUESTS }) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ status: "Reviewing", requestId: "r1" }) });
  });
});

describe("AdminCustomRequests", () => {
  it("loads and lists requests", async () => {
    render(<AdminCustomRequests />);
    await waitFor(() => expect(screen.getByText("Krishna")).toBeTruthy());
    expect(screen.getByText("Ram")).toBeTruthy();
  });

  it("lets admin change a status via the dropdown", async () => {
    render(<AdminCustomRequests />);
    const select = await waitFor(() => screen.getAllByRole("combobox")[0]);
    fireEvent.change(select, { target: { value: "Contacted" } });
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/admin/custom-requests/r1",
        expect.objectContaining({ method: "PATCH" })
      )
    );
  });
});
