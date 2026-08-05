import { describe, it, expect } from "vitest";
import User from "./User.js";

describe("User model", () => {
  it("requires name, email, and passwordHash", () => {
    const err = new User({}).validateSync();
    expect(err.errors.name).toBeDefined();
    expect(err.errors.email).toBeDefined();
    expect(err.errors.passwordHash).toBeDefined();
  });

  it("defaults role to customer", () => {
    const user = new User({ name: "Asha", email: "a@b.com", passwordHash: "x" });
    expect(user.role).toBe("customer");
  });

  it("rejects a role outside the enum", () => {
    const err = new User({
      name: "Asha",
      email: "a@b.com",
      passwordHash: "x",
      role: "superadmin",
    }).validateSync();
    expect(err.errors.role).toBeDefined();
  });

  it("rejects a malformed email", () => {
    const err = new User({
      name: "Asha",
      email: "not-an-email",
      passwordHash: "x",
    }).validateSync();
    expect(err.errors.email).toBeDefined();
  });

  it("lowercases and trims the email on assignment", () => {
    const user = new User({
      name: "Asha",
      email: "  MixedCase@Example.COM  ",
      passwordHash: "x",
    });
    expect(user.email).toBe("mixedcase@example.com");
  });

  it("hides passwordHash from default query results (select:false)", () => {
    expect(User.schema.path("passwordHash").options.select).toBe(false);
  });

  it("declares a unique index on email", () => {
    expect(User.schema.path("email").options.unique).toBe(true);
  });

  it("defaults addresses to an empty array", () => {
    const user = new User({ name: "Asha", email: "a@b.com", passwordHash: "x" });
    expect(user.addresses).toHaveLength(0);
  });
});
