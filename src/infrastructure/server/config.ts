import path from "node:path";
import { z } from "zod";

const bool = z
  .string()
  .optional()
  .transform((v) => (v === undefined ? undefined : !["false", "0", "no", "off", ""].includes(v.trim().toLowerCase())));

const envSchema = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  HOST: z.string().default("0.0.0.0"),
  KQ_DATA_DIR: z.string().default("./data"),
  KQ_SEED_DEMO: bool,
  KQ_CLIENT_DIR: z.string().optional(),
  KQ_LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  NODE_ENV: z.string().default("development"),
  KQ_ADMIN_USERNAME: z.string().trim().toLowerCase().default("admin"),
  KQ_ADMIN_PASSWORD: z.string().min(8, "KQ_ADMIN_PASSWORD needs at least 8 characters").optional(),
  KQ_MODERATION_MODE: z.enum(["manual", "auto"]).default("manual"),
  KQ_CORS_ORIGINS: z.string().optional(),
  KQ_SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
});

/** Development-only default for the temporary admin account. */
export const DEV_ADMIN_PASSWORD = "admin12345";

export interface ServerConfig {
  port: number;
  host: string;
  dataDir: string;
  seedDemo: boolean;
  production: boolean;
  /** built SPA served in production */
  clientDir: string;
  logLevel: "debug" | "info" | "warn" | "error";
  admin: { username: string; password: string | undefined };
  moderationMode: "manual" | "auto";
  /** origins allowed to call the API from another host (web client deployed separately) */
  corsOrigins: string[];
  sessionTtlSeconds: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const e = envSchema.parse(env);
  return {
    port: e.PORT,
    host: e.HOST,
    dataDir: path.resolve(e.KQ_DATA_DIR),
    seedDemo: e.KQ_SEED_DEMO ?? true,
    production: e.NODE_ENV === "production",
    clientDir: path.resolve(e.KQ_CLIENT_DIR ?? "web/dist"),
    logLevel: e.KQ_LOG_LEVEL,
    admin: {
      username: e.KQ_ADMIN_USERNAME,
      // production must set a password explicitly; development falls back to a known one
      password: e.KQ_ADMIN_PASSWORD ?? (e.NODE_ENV === "production" ? undefined : DEV_ADMIN_PASSWORD),
    },
    moderationMode: e.KQ_MODERATION_MODE,
    corsOrigins: (e.KQ_CORS_ORIGINS ?? "")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    sessionTtlSeconds: e.KQ_SESSION_TTL_DAYS * 24 * 3600,
  };
}
