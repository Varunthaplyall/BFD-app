import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "./password.js";

describe("password helpers", () => {
  it("hashes and verifies a password round-trip", async () => {
    const hash = await hashPassword("correct-horse-battery");
    expect(hash).not.toBe("correct-horse-battery");
    await expect(verifyPassword("correct-horse-battery", hash)).resolves.toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("correct-horse-battery");
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("produces a different hash for the same password (salt)", async () => {
    const [a, b] = [await hashPassword("same-password"), await hashPassword("same-password")];
    expect(a).not.toBe(b);
  });

  it("returns false for non-string inputs", async () => {
    await expect(verifyPassword(undefined, "hash")).resolves.toBe(false);
    await expect(verifyPassword("pw", undefined)).resolves.toBe(false);
  });
});
