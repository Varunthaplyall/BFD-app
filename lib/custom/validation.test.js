import { describe, it, expect } from "vitest";
import { validateCustomRequest } from "./validation.js";

describe("validateCustomRequest", () => {
  it("passes a complete request", () => {
    const r = validateCustomRequest({
      characterName: "Krishna",
      eventType: "school",
      qty: 1,
    });
    expect(r.ok).toBe(true);
  });

  it("fails when required fields missing", () => {
    const r = validateCustomRequest({});
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual(expect.arrayContaining(["characterName is required", "eventType is required", "qty is required"]));
  });

  it("fails on non-positive qty", () => {
    const r = validateCustomRequest({ characterName: "K", eventType: "s", qty: 0 });
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("qty must be a positive integer");
  });

  it("fails on negative budget", () => {
    const r = validateCustomRequest({ characterName: "K", eventType: "s", qty: 1, budget: -5 });
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("budget cannot be negative");
  });
});
