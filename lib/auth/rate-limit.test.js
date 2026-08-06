import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createRateLimiter } from "./rate-limit.js";

describe("createRateLimiter", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("allows calls up to the limit, then blocks", () => {
    const isAllowed = createRateLimiter({ limit: 2, windowMs: 60_000 });
    expect(isAllowed("ip-1")).toBe(true);
    expect(isAllowed("ip-1")).toBe(true);
    expect(isAllowed("ip-1")).toBe(false);
  });

  it("tracks keys independently", () => {
    const isAllowed = createRateLimiter({ limit: 1, windowMs: 60_000 });
    expect(isAllowed("ip-1")).toBe(true);
    expect(isAllowed("ip-2")).toBe(true);
    expect(isAllowed("ip-1")).toBe(false);
  });

  it("resets once the window elapses", () => {
    const isAllowed = createRateLimiter({ limit: 1, windowMs: 60_000 });
    expect(isAllowed("ip-1")).toBe(true);
    expect(isAllowed("ip-1")).toBe(false);
    vi.advanceTimersByTime(60_001);
    expect(isAllowed("ip-1")).toBe(true);
  });
});
