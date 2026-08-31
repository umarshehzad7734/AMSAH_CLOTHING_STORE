import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

/**
 * A small fixed-window rate limiter backed by the database.
 *
 * It lives in Postgres rather than memory because the app may run on several
 * server instances (Vercel, Render), where an in-memory counter would let an
 * attacker simply spread requests across them.
 */

export type RateLimitResult = {
  allowed: boolean;
  /** How many attempts remain in the current window. */
  remaining: number;
  /** Seconds until the window resets. */
  retryAfter: number;
};

/**
 * Counts one attempt against `key`. Returns `allowed: false` once `limit`
 * attempts have been made inside `windowSeconds`.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000);

  try {
    const existing = await prisma.rateLimit.findUnique({ where: { key } });

    // No window, or the previous one has passed: start a fresh one.
    if (!existing || existing.expiresAt <= now) {
      await prisma.rateLimit.upsert({
        where: { key },
        update: { count: 1, expiresAt },
        create: { key, count: 1, expiresAt },
      });
      return { allowed: true, remaining: limit - 1, retryAfter: windowSeconds };
    }

    if (existing.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.max(1, Math.ceil((existing.expiresAt.getTime() - now.getTime()) / 1000)),
      };
    }

    const updated = await prisma.rateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    });

    return {
      allowed: true,
      remaining: Math.max(0, limit - updated.count),
      retryAfter: Math.ceil((existing.expiresAt.getTime() - now.getTime()) / 1000),
    };
  } catch {
    // A limiter outage must not lock legitimate customers out of the store.
    return { allowed: true, remaining: limit, retryAfter: 0 };
  }
}

/** Clears the counter, e.g. after a successful sign-in. */
export async function resetRateLimit(key: string) {
  try {
    await prisma.rateLimit.deleteMany({ where: { key } });
  } catch {
    // Nothing to do — the window will expire on its own.
  }
}

/**
 * Best-effort client IP from the proxy headers Vercel and Render set.
 * Returns "unknown" when it cannot be determined, which simply means those
 * requests share one bucket.
 */
export async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 45);
  }
  return headerList.get("x-real-ip")?.slice(0, 45) ?? "unknown";
}

/** Human-readable wait time for a message shown to the customer. */
export function describeWait(seconds: number): string {
  if (seconds <= 60) return "a minute";
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

/** Deletes windows that have already expired. Safe to call occasionally. */
export async function pruneRateLimits() {
  try {
    await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  } catch {
    // Not important enough to surface.
  }
}
