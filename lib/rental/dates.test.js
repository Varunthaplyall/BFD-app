import { describe, it, expect } from "vitest";
import { rentalDays } from "./dates.js";

describe("rentalDays (client)", () => {
  it("counts inclusive calendar days", () => {
    expect(rentalDays(new Date("2026-10-01"), new Date("2026-10-03"))).toBe(3);
  });
  it("minimum 1 day", () => {
    expect(rentalDays(new Date("2026-10-01"), new Date("2026-10-01"))).toBe(1);
  });
});
