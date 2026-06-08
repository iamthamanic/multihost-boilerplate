/**
 * In-memory sliding-window rate limiter for /v1/* routes.
 * Location: server/middleware/rate-limit.ts
 */

import type { Context, Next } from "hono";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function createRateLimitMiddleware(rpm: number) {
  const windowMs = 60_000;

  return async (c: Context, next: Next) => {
    const key = c.req.header("x-forwarded-for") ?? c.req.header("x-real-ip") ?? "local";
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || now >= bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      await next();
      return;
    }

    if (bucket.count >= rpm) {
      return c.json({ error: "Rate limit exceeded" }, 429);
    }

    bucket.count += 1;
    await next();
  };
}
