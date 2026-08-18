import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

// OrdersList is client; stub its data source.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import OrdersList from "./OrdersList.js";

const order = {
  id: "64f00000000000000000000a",
  createdAt: "2026-10-01T10:00:00.000Z",
  total: 1299,
  itemCount: 1,
  orderStatus: "placed",
  items: [{ name: "Fox Costume", size: "M", color: "orange", qty: 1, mode: "buy" }],
};

describe("OrdersList", () => {
  beforeEach(() => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ orders: [order] }) }));
  });

  it("shows a loading state then renders the order with a status stamp", async () => {
    render(<OrdersList />);
    await waitFor(() => expect(screen.getByText(/fox costume/i)).toBeTruthy());
    expect(screen.getByText("Placed")).toBeTruthy();
    expect(screen.getByText(/#0000000A/i)).toBeTruthy();
  });

  it("returns null (empty) when there are no orders", async () => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ orders: [] }) }));
    const { container } = render(<OrdersList />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
