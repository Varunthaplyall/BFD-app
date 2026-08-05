import { describe, it, expect } from "vitest";
import { formatINR } from "./format.js";

describe("formatINR", () => {
  it("formats a rupee amount with the INR symbol and Indian grouping", () => {
    expect(formatINR(1299)).toBe("₹1,299");
    expect(formatINR(150000)).toBe("₹1,50,000");
  });

  it("shows no paise (whole rupees only)", () => {
    expect(formatINR(499.5)).toBe("₹500");
  });

  it("formats zero", () => {
    expect(formatINR(0)).toBe("₹0");
  });
});
