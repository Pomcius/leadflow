// Minimal in-memory rate limiter for the public /api/inquiries endpoint.
//
// This is intentionally simple and process-local: it stops naive repeated
// submissions from a single browser/IP during a demo, but it is NOT safe
// for a multi-instance production deployment (each instance has its own
// counters, and it resets on restart). For production, replace this with
// a shared store such as Upstash Redis (`@upstash/ratelimit`) or a
// database-backed limiter - the call site (app/api/inquiries/route.ts)
// only needs `checkRateLimit(key)` to keep returning { allowed, retryAfterMs }.

interface Bucket {
  count: number;
  windowStart: number;
}

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

declare global {
  var __leadflowRateLimitBuckets: Map<string, Bucket> | undefined;
}

function getBuckets(): Map<string, Bucket> {
  if (!globalThis.__leadflowRateLimitBuckets) {
    globalThis.__leadflowRateLimitBuckets = new Map();
  }
  return globalThis.__leadflowRateLimitBuckets;
}

export function checkRateLimit(key: string): { allowed: boolean; retryAfterMs: number } {
  const buckets = getBuckets();
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now - bucket.windowStart > WINDOW_MS) {
    buckets.set(key, { count: 1, windowStart: now });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (bucket.count >= MAX_REQUESTS_PER_WINDOW) {
    return { allowed: false, retryAfterMs: WINDOW_MS - (now - bucket.windowStart) };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}
