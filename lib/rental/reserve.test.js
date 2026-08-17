import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the bits we don't own so we test the reservation logic, not Mongo.
vi.mock("../../lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Product.js", () => ({ default: { find: vi.fn() } }));
vi.mock("../../models/RentalReservation.js", () => ({
  default: { create: vi.fn(), find: vi.fn() },
}));
vi.mock("../../models/User.js", () => ({ default: {} }));

import { reserveRental } from "./reserve.js";
import RentalReservation from "../../models/RentalReservation.js";
import Product from "../../models/Product.js";

const PID = "64f0000000000000000000a1";
const VID = "64f0000000000000000000a2";

function baseProduct(overrides = {}) {
  return {
    _id: PID,
    name: "Krishna Costume",
    fulfillment: { sale: true, rental: true },
    rentalPricePerDay: 100,
    securityDeposit: 500,
    rentalStock: 3,
    variants: [{ _id: VID, size: "M", color: "blue", stock: 5, rentalStock: 3 }],
    ...overrides,
  };
}

function buildReq(overrides = {}) {
  return {
    items: [{ productId: PID, variantId: VID, qty: 1 }],
    startDate: new Date("2026-10-01"),
    returnDate: new Date("2026-10-03"),
    pickupMethod: "store",
    ...overrides,
  };
}

beforeEach(() => {
  Product.find = vi.fn(() => ({ lean: () => Promise.resolve([]) }));
  RentalReservation.find = vi.fn(() => ({ lean: () => Promise.resolve([]) }));
  RentalReservation.create = vi.fn(() => Promise.resolve({ _id: "newid", total: 800 }));
});

describe("reserveRental", () => {
  it("rejects when items array is empty", async () => {
    await expect(reserveRental("u1", buildReq({ items: [] }))).rejects.toThrow(
      /at least one item/i
    );
  });

  it("rejects a product that is not rental-enabled", async () => {
    Product.find = vi.fn(() => ({
      lean: () => Promise.resolve([baseProduct({ fulfillment: { sale: true, rental: false } })]),
    }));
    await expect(reserveRental("u1", buildReq())).rejects.toThrow(/rental is not available/i);
  });

  it("rejects a missing variant", async () => {
    Product.find = vi.fn(() => ({ lean: () => Promise.resolve([baseProduct()]) }));
    await expect(
      reserveRental("u1", buildReq({ items: [{ productId: PID, variantId: "nope", qty: 1 }] }))
    ).rejects.toThrow(/variant not found/i);
  });

  it("rejects when requested qty exceeds available rental stock for the window", async () => {
    // 3 in pool, but 2 already reserved over the window -> only 1 available
    Product.find = vi.fn(() => ({ lean: () => Promise.resolve([baseProduct()]) }));
    const overlapping = [
      {
        reservationStatus: "confirmed",
        startDate: new Date("2026-10-01"),
        returnDate: new Date("2026-10-03"),
        qty: 2,
      },
    ];
    RentalReservation.find = vi.fn(() => ({ lean: () => Promise.resolve(overlapping) }));
    await expect(
      reserveRental("u1", buildReq({ items: [{ productId: PID, variantId: VID, qty: 2 }] }))
    ).rejects.toThrow(/insufficient rental stock/i);
  });

  it("rejects a returnDate before startDate", async () => {
    Product.find = vi.fn(() => ({ lean: () => Promise.resolve([baseProduct()]) }));
    RentalReservation.find = vi.fn(() => ({ lean: () => Promise.resolve([]) }));
    await expect(
      reserveRental(
        "u1",
        buildReq({
          startDate: new Date("2026-10-05"),
          returnDate: new Date("2026-10-03"),
        })
      )
    ).rejects.toThrow(/returnDate must be on or after startDate/i);
  });

  it("creates a reservation with server-computed pricing when stock is free", async () => {
    Product.find = vi.fn(() => ({ lean: () => Promise.resolve([baseProduct()]) }));
    RentalReservation.find = vi.fn(() => ({ lean: () => Promise.resolve([]) })); // nothing overlapping
    const created = { _id: "newid", total: 800 };
    RentalReservation.create = vi.fn(() => Promise.resolve(created));

    const result = await reserveRental("u1", buildReq());

    expect(RentalReservation.create).toHaveBeenCalledTimes(1);
    const doc = RentalReservation.create.mock.calls[0][0];
    // 100/day * 3 days * 1 qty = 300 subtotal + 500 deposit = 800 total
    expect(doc.rentalSubtotal).toBe(300);
    expect(doc.total).toBe(800);
    expect(doc.securityDeposit).toBe(500);
    expect(doc.reservationStatus).toBe("pending");
    expect(doc.paymentStatus).toBe("pending");
    expect(result).toBe(created);
  });
});
