import { describe, it, expect } from "vitest";
import {
  datesOverlap,
  reservedQtyOverlapping,
  computeAvailableUnits,
} from "./availability.js";

const day = (d) => new Date(`2026-10-${String(d).padStart(2, "0")}T00:00:00.000Z`);
const res = (over, status = "confirmed", qty = 1) => ({
  reservationStatus: status,
  startDate: over[0],
  returnDate: over[1],
  qty,
});

describe("datesOverlap", () => {
  it("detects overlapping ranges", () => {
    expect(datesOverlap(day(1), day(5), day(3), day(8))).toBe(true);
  });
  it("treats touching boundaries as overlapping", () => {
    // return on the 5th, next starts on the 5th — same unit can't be reused
    expect(datesOverlap(day(1), day(5), day(5), day(9))).toBe(true);
  });
  it("returns false for non-overlapping ranges", () => {
    expect(datesOverlap(day(1), day(5), day(6), day(9))).toBe(false);
  });
});

describe("reservedQtyOverlapping", () => {
  it("sums qty of overlapping active reservations only", () => {
    const reservations = [
      res([day(1), day(5)], "confirmed", 2),
      res([day(4), day(8)], "confirmed", 1),
      res([day(20), day(25)], "confirmed", 9), // outside window -> ignored
    ];
    expect(reservedQtyOverlapping(reservations, day(3), day(6))).toBe(3);
  });

  it("ignores non-active statuses (returned/cancelled/completed)", () => {
    const reservations = [
      res([day(1), day(5)], "returned", 3),
      res([day(1), day(5)], "cancelled", 3),
      res([day(1), day(5)], "completed", 3),
      res([day(1), day(5)], "failed", 3),
    ];
    expect(reservedQtyOverlapping(reservations, day(2), day(3))).toBe(0);
  });

  it("counts pending/ready/out as active holds", () => {
    const reservations = [
      res([day(1), day(5)], "pending", 1),
      res([day(1), day(5)], "ready", 1),
      res([day(1), day(5)], "out", 1),
    ];
    expect(reservedQtyOverlapping(reservations, day(2), day(3))).toBe(3);
  });
});

describe("computeAvailableUnits", () => {
  it("subtracts overlapping reserved qty from rentalStock", () => {
    const reservations = [res([day(1), day(5)], "confirmed", 2)];
    // pool of 5, 2 reserved over the window -> 3 free
    expect(
      computeAvailableUnits({
        rentalStock: 5,
        reservations,
        requestedStart: day(3),
        requestedReturn: day(4),
      })
    ).toBe(3);
  });

  it("clamps to zero when overbooked", () => {
    const reservations = [res([day(1), day(5)], "confirmed", 5)];
    expect(
      computeAvailableUnits({
        rentalStock: 3,
        reservations,
        requestedStart: day(2),
        requestedReturn: day(3),
      })
    ).toBe(0);
  });

  it("returns full pool when nothing overlaps", () => {
    const reservations = [res([day(20), day(25)], "confirmed", 5)];
    expect(
      computeAvailableUnits({
        rentalStock: 4,
        reservations,
        requestedStart: day(2),
        requestedReturn: day(3),
      })
    ).toBe(4);
  });

  it("treats an empty reservation list as fully available", () => {
    expect(
      computeAvailableUnits({
        rentalStock: 6,
        reservations: [],
        requestedStart: day(2),
        requestedReturn: day(3),
      })
    ).toBe(6);
  });
});
