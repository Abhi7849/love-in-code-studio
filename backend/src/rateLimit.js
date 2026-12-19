'use strict';
// Fixed-window limiter, in-memory (single instance). v116: map bounded —
// purani window saaf + hard cap par sabse purani entries evict (IP-flood
// se memory unbounded nahi badhegi).
function createRateLimiter({ limit = 120, windowMs = 60000, now = Date.now, maxKeys = 10000 } = {}) {
  const hits = new Map();
  return function check(id) {
    const t = now();
    const slot = Math.floor(t / windowMs);
    const key = id + ':' + slot;
    if (!hits.has(key) && hits.size >= maxKeys) {
      for (const k of hits.keys()) { if (!k.endsWith(':' + slot)) hits.delete(k); }
      while (hits.size >= maxKeys) hits.delete(hits.keys().next().value);
    }
    const n = (hits.get(key) || 0) + 1;
    hits.set(key, n);
    return { allowed: n <= limit, remaining: Math.max(0, limit - n), retryAfterSec: Math.ceil(((slot + 1) * windowMs - t) / 1000) };
  };
}
module.exports = { createRateLimiter };
