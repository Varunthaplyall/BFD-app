import { describe, it, expect } from "vitest";
import CustomRequest from "./CustomRequest.js";

const base = () => ({
  user: "64f0000000000000000000aa",
  characterName: "Krishna",
  description: "Blue peacock feather krishna",
  eventType: "school",
  eventDate: new Date("2026-12-01"),
  qty: 1,
  ageGroup: "7-10",
  sizeOrMeasurements: "M",
  budget: 1500,
  deliveryRequirement: "store",
});

describe("CustomRequest model", () => {
  it("requires user, characterName, eventType, qty", () => {
    const err = new CustomRequest({}).validateSync();
    expect(err.errors.user).toBeDefined();
    expect(err.errors.characterName).toBeDefined();
    expect(err.errors.eventType).toBeDefined();
    expect(err.errors.qty).toBeDefined();
  });

  it("rejects a non-positive qty", () => {
    const err = new CustomRequest({ ...base(), qty: 0 }).validateSync();
    expect(err.errors.qty).toBeDefined();
  });

  it("defaults status to New", () => {
    const r = new CustomRequest(base());
    expect(r.status).toBe("New");
  });

  it("accepts a valid custom request", () => {
    const err = new CustomRequest(base()).validateSync();
    expect(err).toBeUndefined();
  });

  it("enumerates the lifecycle statuses", () => {
    expect(CustomRequest.schema.path("status").enumValues).toEqual(
      expect.arrayContaining(["New", "Reviewing", "Contacted", "QuotationSent", "Approved", "InProduction", "Ready", "Delivered", "Completed", "Cancelled"])
    );
  });
});
