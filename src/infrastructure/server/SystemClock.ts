import type { Clock } from "@/usecases/ports";

export class SystemClock implements Clock {
  now(): number {
    return Math.floor(Date.now() / 1000);
  }
}

/** Manually controlled clock for tests. */
export class FixedClock implements Clock {
  constructor(public current: number) {}
  now(): number {
    return this.current;
  }
  advance(seconds: number): void {
    this.current += seconds;
  }
}
