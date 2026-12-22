export interface Clock {
  /** Unix time in seconds. */
  now(): number;
}
