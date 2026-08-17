import { describe, it, expect } from "vitest";
import {
  rentalDays,
  calculateRentalSubtotal,
  calculateRentalTotal,
  roundInr,
} from "./pricing.js";

describe("rentalDays", () => {
  it("counts inclusive days between start and return", () => {
    // Oct 1 -> Oct 3 spans 3 days (1,2,3)
    expect(rentalDays(new Date("2026-10-01"), new Date("2026-10-03"))).toBe(3);
  });
  it("returns at least 1 day even for same-day", () => {
    expect(rentalDays(new Date("2026-10-01"), new Date("2026-10-01"))).toBe(1);
  });
  it("uses calendar days, not 24h blocks", () => {
    const start = new Date("2026-10-01T20:00:00Z");
    const ret = new Date("2026-10-03T08:00:00Z");
    expect(rentalDays(start, ret)).toBe(3);
  });
});

describe("calculateRentalSubtotal", () => {
  it("multiplies price/day by days by qty", () => {
    expect(calculateRentalSubtotal(100, 3, 2)).toBe(600);
  });
  it("rounds to the nearest rupee", () => {
    expect(calculateRentalSubtotal(99.99, 3, 1)).toBe(300);
  });
});

describe("calculateRentalTotal", () => {
  it("adds the refundable deposit to the subtotal", () => {
    expect(calculateRentalTotal(600, 500)).toBe(1100);
  });
  it("works with a zero deposit", () => {
    expect(calculateRentalTotal(600, 0)).toBe(600);
  });
});

describe("roundInr", () => {
  it("rounds half up to nearest rupee", () => {
    expect(roundInr(100.4)).toBe(100);
    expect(roundInr(100.6)).toBe(101);
  });
});
