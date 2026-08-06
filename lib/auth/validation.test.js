import { describe, it, expect } from "vitest";
import { validateSignup } from "./validation.js";

describe("validateSignup", () => {
  it("accepts a valid signup", () => {
    const result = validateSignup({ name: "Asha", email: "asha@example.com", password: "longenough" });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it("rejects a missing name", () => {
    const result = validateSignup({ name: "  ", email: "asha@example.com", password: "longenough" });
    expect(result.ok).toBe(false);
    expect(result.errors.name).toMatch(/required/i);
  });

  it("rejects a malformed email", () => {
    const result = validateSignup({ name: "Asha", email: "not-an-email", password: "longenough" });
    expect(result.ok).toBe(false);
    expect(result.errors.email).toMatch(/valid email/i);
  });

  it("rejects a too-short password", () => {
    const result = validateSignup({ name: "Asha", email: "asha@example.com", password: "short" });
    expect(result.ok).toBe(false);
    expect(result.errors.password).toMatch(/8/i);
  });

  it("rejects a missing payload", () => {
    const result = validateSignup();
    expect(result.ok).toBe(false);
    expect(result.errors.name).toBeDefined();
  });
});
