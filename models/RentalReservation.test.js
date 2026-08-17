import { describe, it, expect } from "vitest";
import RentalReservation from "./RentalReservation.js";

const validBase = () => ({
  user: "64f0000000000000000000aa",
  items: [
    {
      product: "64f0000000000000000000bb",
      variant: "64f0000000000000000000cc",
      qty: 1,
      pricePerDay: 100,
    },
  ],
  startDate: new Date("2026-10-01"),
  returnDate: new Date("2026-10-03"),
  securityDeposit: 500,
  rentalSubtotal: 300,
  total: 800,
});

describe("RentalReservation model", () => {
  it("requires user, items, dates, deposit, and totals", () => {
    const err = new RentalReservation({}).validateSync();
    expect(err.errors.user).toBeDefined();
    expect(err.errors.items).toBeDefined();
    expect(err.errors.startDate).toBeDefined();
    expect(err.errors.returnDate).toBeDefined();
    expect(err.errors.securityDeposit).toBeDefined();
  });

  it("rejects when returnDate is before startDate", async () => {
    const r = new RentalReservation({
      ...validBase(),
      startDate: new Date("2026-10-05"),
      returnDate: new Date("2026-10-03"),
    });
    await expect(r.validate()).rejects.toMatchObject({
      errors: { returnDate: expect.anything() },
    });
  });

  it("rejects an empty items array", () => {
    const err = new RentalReservation({ ...validBase(), items: [] }).validateSync();
    expect(err.errors.items).toBeDefined();
  });

  it("rejects a non-positive deposit", () => {
    const err = new RentalReservation({ ...validBase(), securityDeposit: 0 }).validateSync();
    expect(err.errors.securityDeposit).toBeDefined();
  });

  it("defaults paymentStatus to pending and reservationStatus to pending", () => {
    const r = new RentalReservation(validBase());
    expect(r.paymentStatus).toBe("pending");
    expect(r.reservationStatus).toBe("pending");
  });

  it("accepts a fully valid reservation", () => {
    const err = new RentalReservation(validBase()).validateSync();
    expect(err).toBeUndefined();
  });

  it("accepts pickupMethod store/delivery enum", () => {
    expect(
      RentalReservation.schema.path("pickupMethod").enumValues
    ).toContain("delivery");
  });
});
