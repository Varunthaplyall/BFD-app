// In-memory sliding-window rate limiter keyed by a string (request IP).
// Best-effort on serverless: each cold instance keeps its own map, so the
// limit bounds per-instance traffic, not global traffic.
export function createRateLimiter({ limit, windowMs }) {
  const hits = new Map();

  function prune(now) {
    for (const [key, timestamps] of hits) {
      const recent = timestamps.filter((t) => now - t < windowMs);
      if (recent.length === 0) hits.delete(key);
      else hits.set(key, recent);
    }
  }

  return function isAllowed(key) {
    const now = Date.now();
    prune(now);
    const timestamps = hits.get(key) ?? [];
    if (timestamps.length >= limit) return false;
    timestamps.push(now);
    hits.set(key, timestamps);
    return true;
  };
}
