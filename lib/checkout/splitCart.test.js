import { describe, it, expect } from "vitest";
import { splitCartByMode, rentalLines, buyLines } from "./splitCart.js";

const cart = [
  { mode: "buy", productId: "p1", qty: 1, size: "M", color: "red" },
  { mode: "rent", productId: "p2", qty: 2, size: "L", color: "blue", startDate: "2026-10-01", returnDate: "2026-10-03" },
  { mode: "rent", productId: "p3", qty: 1, size: "S", color: "green", startDate: "2026-10-05", returnDate: "2026-10-07" },
];

describe("splitCartByMode", () => {
  it("separates buy and rent lines", () => {
    const { buy, rent } = splitCartByMode(cart);
    expect(buy).toHaveLength(1);
    expect(rent).toHaveLength(2);
  });

  it("rentalLines helper filters rental lines", () => {
    expect(rentalLines(cart)).toHaveLength(2);
  });

  it("buyLines helper filters buy lines", () => {
    expect(buyLines(cart)).toHaveLength(1);
  });
});
