import type { LogMeta, Logger } from "@/usecases/ports";

type Level = "debug" | "info" | "warn" | "error";
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** Human-readable logs to stdout/stderr. */
export class ConsoleLogger implements Logger {
  constructor(private readonly minLevel: Level = "info") {}

  private log(level: Level, message: string, meta?: LogMeta): void {
    if (ORDER[level] < ORDER[this.minLevel]) return;
    const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} ${message}${meta ? ` ${JSON.stringify(meta)}` : ""}`;
    if (level === "error" || level === "warn") console.error(line);
    else console.log(line);
  }

  debug(message: string, meta?: LogMeta): void {
    this.log("debug", message, meta);
  }
  info(message: string, meta?: LogMeta): void {
    this.log("info", message, meta);
  }
  warn(message: string, meta?: LogMeta): void {
    this.log("warn", message, meta);
  }
  error(message: string, meta?: LogMeta): void {
    this.log("error", message, meta);
  }
}

/** Swallows everything (tests). */
export class SilentLogger implements Logger {
  debug(): void {}
  info(): void {}
  warn(): void {}
  error(): void {}
}
