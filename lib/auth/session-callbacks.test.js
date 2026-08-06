import { describe, it, expect } from "vitest";
import { sessionCallbacks } from "./session-callbacks.js";

describe("session callbacks", () => {
  it("jwt copies user id and role onto the token on sign-in", async () => {
    const token = await sessionCallbacks.jwt({ token: {}, user: { id: "abc", role: "admin" } });
    expect(token.id).toBe("abc");
    expect(token.role).toBe("admin");
  });

  it("jwt leaves the token untouched without a user", async () => {
    const token = await sessionCallbacks.jwt({ token: { id: "abc" }, user: undefined });
    expect(token).toEqual({ id: "abc" });
  });

  it("session copies token id and role onto session.user", async () => {
    const session = await sessionCallbacks.session({
      session: { user: {} },
      token: { id: "abc", role: "customer" },
    });
    expect(session.user.id).toBe("abc");
    expect(session.user.role).toBe("customer");
  });

  it("session leaves session.user unchanged when the token has no id", async () => {
    const session = await sessionCallbacks.session({ session: { user: {} }, token: {} });
    expect(session.user.id).toBeUndefined();
  });
});
