import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/User.js", () => ({
  default: { findOne: vi.fn(), create: vi.fn() },
}));

import { registerUser } from "./signup.js";
import { connectToDatabase } from "../db.js";
import User from "../../models/User.js";

describe("registerUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects an invalid payload without touching the DB", async () => {
    const result = await registerUser({ name: "", email: "bad", password: "x" });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  it("returns 409 when the email is already registered", async () => {
    User.findOne.mockResolvedValue({ _id: "existing" });
    const result = await registerUser({ name: "Asha", email: "asha@example.com", password: "longenough" });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(409);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("creates a user with a hashed password and defaults role to customer", async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockImplementation(async (doc) => ({ _id: "new-id", ...doc }));
    const result = await registerUser({ name: "Asha", email: "asha@example.com", password: "longenough" });
    expect(result.ok).toBe(true);
    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Asha",
        email: "asha@example.com",
        role: "customer",
        passwordHash: expect.not.stringMatching(/longenough/),
      })
    );
    expect(result.user).toEqual({ id: "new-id", name: "Asha", email: "asha@example.com", role: "customer" });
  });
});
