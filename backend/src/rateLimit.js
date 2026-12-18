'use strict';
// Fixed-window limiter, in-memory (single instance). For multi-instance deploys
// move this to Redis/Upstash - noted in README.
function createRateLimiter({ limit = 120, windowMs = 60000, now = Date.now } = {}) {
  const hits = new Map();
  return function check(id) {
    const t = now();
    const slot = Math.floor(t / windowMs);
    const key = id + ':' + slot;
    const n = (hits.get(key) || 0) + 1;
    hits.set(key, n);
    if (hits.size > 10000) for (const k of hits.keys()) if (!k.endsWith(':' + slot)) hits.delete(k);
    return { allowed: n <= limit, remaining: Math.max(0, limit - n), retryAfterSec: Math.ceil(((slot + 1) * windowMs - t) / 1000) };
  };
}
module.exports = { createRateLimiter };
