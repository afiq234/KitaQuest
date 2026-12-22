import type { Clock, RateLimiter } from "@/usecases/ports";

interface Bucket {
  tokens: number;
  updatedAt: number;
}

const MAX_BUCKETS = 10_000;

/** Classic token bucket per key: `capacity` tokens, refilled continuously over `periodSeconds`. */
export class TokenBucketRateLimiter implements RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly refillPerSecond: number;

  constructor(
    private readonly capacity: number,
    periodSeconds: number,
    private readonly clock: Clock,
  ) {
    this.refillPerSecond = capacity / periodSeconds;
  }

  tryConsume(key: string, cost = 1): boolean {
    const now = this.clock.now();
    const bucket = this.refill(key, now);
    if (bucket.tokens < cost) return false;
    bucket.tokens -= cost;
    return true;
  }

  private refill(key: string, now: number): Bucket {
    let bucket = this.buckets.get(key);
    if (!bucket) {
      if (this.buckets.size >= MAX_BUCKETS) this.prune(now);
      bucket = { tokens: this.capacity, updatedAt: now };
      this.buckets.set(key, bucket);
      return bucket;
    }
    const elapsed = Math.max(0, now - bucket.updatedAt);
    bucket.tokens = Math.min(this.capacity, bucket.tokens + elapsed * this.refillPerSecond);
    bucket.updatedAt = now;
    return bucket;
  }

  /** Drops buckets that would be full anyway. */
  private prune(now: number): void {
    for (const [key, b] of this.buckets)
      if (b.tokens + (now - b.updatedAt) * this.refillPerSecond >= this.capacity) this.buckets.delete(key);
  }
}

/** A limiter that never limits (trusted internal publishers, tests). */
export class UnlimitedRateLimiter implements RateLimiter {
  tryConsume(): boolean {
    return true;
  }
}
