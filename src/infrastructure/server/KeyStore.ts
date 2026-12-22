import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { SecretKey } from "@/usecases/ports";

const HEX_KEY = /^[0-9a-f]{64}$/;

/**
 * Loads the node's secret key from `<dataDir>/node.key` (hex), creating it once with mode 0600.
 * Throws if an existing key file is corrupt (never silently replaces an identity).
 */
export function loadOrCreateNodeKey(dataDir: string): SecretKey {
  const file = path.join(dataDir, "node.key");
  if (existsSync(file)) {
    const hex = readFileSync(file, "utf8").trim().toLowerCase();
    if (!HEX_KEY.test(hex)) throw new Error(`${file} does not contain a 64-char hex secret key`);
    return Uint8Array.from(Buffer.from(hex, "hex"));
  }
  mkdirSync(dataDir, { recursive: true });
  const key = randomBytes(32);
  writeFileSync(file, `${key.toString("hex")}\n`, { mode: 0o600, flag: "wx" });
  chmodSync(file, 0o600);
  return Uint8Array.from(key);
}

/** Deterministic demo NPC keys derived from the node key: sha256(nodeKey || "kitaquest-npc:" || index). */
export function deriveNpcKeys(nodeKey: SecretKey, count: number): SecretKey[] {
  return Array.from({ length: count }, (_, i) =>
    Uint8Array.from(createHash("sha256").update(nodeKey).update(`kitaquest-npc:${i}`).digest()),
  );
}
