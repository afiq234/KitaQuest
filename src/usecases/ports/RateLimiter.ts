/** Per-key rate limiting. `tryConsume` returns false when the key is over its budget. */
export interface RateLimiter {
  tryConsume(key: string, cost?: number): boolean;
}
