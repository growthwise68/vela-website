import type { NextRequest } from "next/server";

export function getClientIp(req: NextRequest): string {
  const first = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first || req.headers.get("x-real-ip")?.trim() || "unknown";
}

export function createRateLimiter(windowMs: number, maxRequests: number) {
  const buckets = new Map<string, number[]>();

  function activeFor(key: string, now: number): number[] {
    const cutoff = now - windowMs;
    const active = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (active.length === 0) buckets.delete(key);
    else buckets.set(key, active);
    return active;
  }

  function prune(now: number): void {
    const cutoff = now - windowMs;
    for (const [key, list] of buckets) {
      const active = list.filter((ts) => ts > cutoff);
      if (active.length === 0) buckets.delete(key);
      else buckets.set(key, active);
    }
  }

  return {
    isLimited(key: string, now = Date.now()): boolean {
      return activeFor(key, now).length >= maxRequests;
    },
    record(key: string, now = Date.now()): void {
      if (buckets.size > 500) prune(now);
      const active = activeFor(key, now);
      active.push(now);
      buckets.set(key, active);
    },
    consume(key: string, now = Date.now()): boolean {
      if (buckets.size > 500) prune(now);
      const active = activeFor(key, now);
      if (active.length >= maxRequests) return false;
      active.push(now);
      buckets.set(key, active);
      return true;
    },
    reset(): void {
      buckets.clear();
    },
  };
}

export const payDropoffIpLimiter = createRateLimiter(10 * 60 * 1000, 10);
export const referralRemindIpLimiter = createRateLimiter(15 * 60 * 1000, 3);
export const referralRemindEmailLimiter = createRateLimiter(60 * 60 * 1000, 1);
export const visitIpLimiter = createRateLimiter(10 * 60 * 1000, 60);

export function resetRateLimitsForTests(): void {
  payDropoffIpLimiter.reset();
  referralRemindIpLimiter.reset();
  referralRemindEmailLimiter.reset();
  visitIpLimiter.reset();
}
