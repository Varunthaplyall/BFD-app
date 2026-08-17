import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../../lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../../../models/Product.js", () => ({ default: { find: vi.fn() } }));
vi.mock("../../../../models/RentalReservation.js", () => ({
  default: { find: vi.fn() },
}));

import { GET } from "./route.js";
import Product from "../../../../models/Product.js";
import RentalReservation from "../../../../models/RentalReservation.js";

const VID = "64f0000000000000000000a2";

beforeEach(() => {
  Product.find = vi.fn(() => ({ lean: () => Promise.resolve([]) }));
  RentalReservation.find = vi.fn(() => ({ lean: () => Promise.resolve([]) }));
});

function req(params) {
  const url = `http://localhost/api/rentals/availability?${params}`;
  return new Request(url);
}

describe("GET /api/rentals/availability", () => {
  it("returns 400 when product or variant is missing", async () => {
    const res = await GET(req("variant=" + VID + "&start=2026-10-01&return=2026-10-03"));
    expect(res.status).toBe(400);
  });

  it("returns 400 when dates are missing", async () => {
    const res = await GET(req("product=64f0000000000000000000a1&variant=" + VID));
    expect(res.status).toBe(400);
  });

  it("returns 404 when product is not found", async () => {
    Product.find = vi.fn(() => ({ lean: () => Promise.resolve([]) }));
    const res = await GET(
      req("product=64f0000000000000000000a1&variant=" + VID + "&start=2026-10-01&return=2026-10-03")
    );
    expect(res.status).toBe(404);
  });

  it("returns 404 when variant is not found on the product", async () => {
    Product.find = vi.fn(() => ({
      lean: () =>
        Promise.resolve([
          {
            _id: "64f0000000000000000000a1",
            variants: [{ _id: "other", rentalStock: 5 }],
          },
        ]),
    }));
    const res = await GET(
      req("product=64f0000000000000000000a1&variant=" + VID + "&start=2026-10-01&return=2026-10-03")
    );
    expect(res.status).toBe(404);
  });

  it("computes remaining stock minus overlapping reservations", async () => {
    Product.find = vi.fn(() => ({
      lean: () =>
        Promise.resolve([
          { _id: "64f0000000000000000000a1", variants: [{ _id: VID, rentalStock: 5 }] },
        ]),
    }));
    RentalReservation.find = vi.fn(() => ({
      lean: () =>
        Promise.resolve([
          {
            reservationStatus: "confirmed",
            startDate: new Date("2026-10-01"),
            returnDate: new Date("2026-10-03"),
            qty: 2,
          },
        ]),
    }));
    const res = await GET(
      req("product=64f0000000000000000000a1&variant=" + VID + "&start=2026-10-02&return=2026-10-04")
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.available).toBe(3); // 5 - 2
    expect(json.reservedQty).toBe(2);
    expect(json.rentalStock).toBe(5);
  });
});
