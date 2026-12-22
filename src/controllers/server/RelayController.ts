import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import type { RequestHandler } from "express";
import { type RawData, type WebSocket, WebSocketServer } from "ws";
import { type NostrEvent, type NostrFilter, matchFilters } from "@/models";
import type { EventBus, Logger, PublishEvent, QueryEvents } from "@/usecases";

export interface RelayInfo {
  name: string;
  description: string;
  pubkey?: string;
  software: string;
  version: string;
}

export interface RelayControllerDeps {
  publish: PublishEvent;
  query: QueryEvents;
  bus: EventBus;
  logger: Logger;
  info: RelayInfo;
}

const MAX_SUBSCRIPTIONS = 32;
const MAX_FILTERS = 10;
const MAX_SUB_ID = 64;
const MAX_PAYLOAD = 128 * 1024;
const PING_INTERVAL_MS = 30_000;

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const isIntArray = (v: unknown): v is number[] => Array.isArray(v) && v.every((x) => Number.isInteger(x));

/** Parses one NIP-01 filter; returns null when malformed. */
export function parseFilter(raw: unknown): NostrFilter | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const filter: NostrFilter = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (key === "ids" || key === "authors") {
      if (!isStringArray(value)) return null;
      filter[key] = value;
    } else if (key === "kinds") {
      if (!isIntArray(value)) return null;
      filter.kinds = value;
    } else if (key === "since" || key === "until" || key === "limit") {
      if (!Number.isInteger(value) || (value as number) < 0) return null;
      filter[key] = value as number;
    } else if (/^#[a-zA-Z]$/.test(key)) {
      if (!isStringArray(value)) return null;
      filter[key as `#${string}`] = value;
    }
    // unknown keys (e.g. NIP-50 "search") are ignored
  }
  return filter;
}

interface Connection {
  socket: WebSocket;
  subscriptions: Map<string, NostrFilter[]>;
  alive: boolean;
  unsubscribe: () => void;
}

/** NIP-01 relay over WebSocket (+ NIP-11 info document). Delegates every decision to use cases. */
export class RelayController {
  private readonly wss = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD });
  private readonly connections = new Set<Connection>();
  private pingTimer?: NodeJS.Timeout;

  constructor(private readonly deps: RelayControllerDeps) {
    this.wss.on("connection", (socket) => this.onConnection(socket));
  }

  /** Handles HTTP upgrades for `path`; other upgrade requests are destroyed when `exclusive` is true. */
  attach(server: Server, options: { path?: string; exclusive?: boolean } = {}): void {
    const relayPath = options.path ?? "/relay";
    server.on("upgrade", (req: IncomingMessage, socket: Duplex, head: Buffer) => {
      const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
      if (pathname === relayPath) {
        this.wss.handleUpgrade(req, socket, head, (ws) => this.wss.emit("connection", ws, req));
      } else if (options.exclusive) {
        socket.destroy();
      }
    });
    this.pingTimer = setInterval(() => this.heartbeat(), PING_INTERVAL_MS);
    this.pingTimer.unref();
  }

  /** NIP-11: GET / with `Accept: application/nostr+json`. */
  nip11(): RequestHandler {
    const document = {
      ...this.deps.info,
      supported_nips: [1, 9, 11, 22, 25, 72],
      limitation: { max_message_length: MAX_PAYLOAD, max_subscriptions: MAX_SUBSCRIPTIONS, max_filters: MAX_FILTERS },
    };
    return (req, res, next) => {
      if (!req.headers.accept?.includes("application/nostr+json")) return next();
      res.set({
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET",
      });
      res.type("application/nostr+json").send(JSON.stringify(document));
    };
  }

  async close(): Promise<void> {
    clearInterval(this.pingTimer);
    for (const conn of this.connections) conn.socket.close(1001, "server shutting down");
    await new Promise<void>((resolve) => this.wss.close(() => resolve()));
  }

  /* ---------------- connection lifecycle ---------------- */

  private onConnection(socket: WebSocket): void {
    const conn: Connection = { socket, subscriptions: new Map(), alive: true, unsubscribe: () => {} };
    conn.unsubscribe = this.deps.bus.subscribe((event) => this.deliver(conn, event));
    this.connections.add(conn);

    socket.on("pong", () => (conn.alive = true));
    socket.on("message", (data) => void this.onMessage(conn, data));
    socket.on("close", () => this.cleanup(conn));
    socket.on("error", (err) => {
      this.deps.logger.warn("relay socket error", { error: String(err) });
      this.cleanup(conn);
    });
  }

  private cleanup(conn: Connection): void {
    conn.unsubscribe();
    conn.subscriptions.clear();
    this.connections.delete(conn);
  }

  private heartbeat(): void {
    for (const conn of this.connections) {
      if (!conn.alive) {
        conn.socket.terminate();
        this.cleanup(conn);
        continue;
      }
      conn.alive = false;
      conn.socket.ping();
    }
  }

  private send(conn: Connection, message: unknown[]): void {
    if (conn.socket.readyState === conn.socket.OPEN) conn.socket.send(JSON.stringify(message));
  }

  private deliver(conn: Connection, event: NostrEvent): void {
    for (const [subId, filters] of conn.subscriptions)
      if (matchFilters(filters, event)) this.send(conn, ["EVENT", subId, event]);
  }

  /* ---------------- NIP-01 messages ---------------- */

  private async onMessage(conn: Connection, data: RawData): Promise<void> {
    let message: unknown;
    try {
      message = JSON.parse(data.toString());
    } catch {
      return this.send(conn, ["NOTICE", "error: message is not valid JSON"]);
    }
    if (!Array.isArray(message) || typeof message[0] !== "string")
      return this.send(conn, ["NOTICE", "error: expected a JSON array like [\"REQ\", …]"]);

    try {
      switch (message[0]) {
        case "EVENT":
          return await this.onEvent(conn, message[1]);
        case "REQ":
          return await this.onReq(conn, message[1], message.slice(2));
        case "CLOSE":
          if (typeof message[1] === "string") conn.subscriptions.delete(message[1]);
          return;
        default:
          return this.send(conn, ["NOTICE", `error: unsupported message type ${message[0]}`]);
      }
    } catch (err) {
      this.deps.logger.error("relay message failed", { type: message[0], error: String(err) });
      this.send(conn, ["NOTICE", "error: internal error"]);
    }
  }

  private async onEvent(conn: Connection, raw: unknown): Promise<void> {
    if (!raw || typeof raw !== "object") return this.send(conn, ["NOTICE", "invalid: EVENT needs an event object"]);
    const result = await this.deps.publish.execute(raw);
    this.send(conn, ["OK", result.eventId, result.ok, result.message]);
  }

  private async onReq(conn: Connection, subId: unknown, rawFilters: unknown[]): Promise<void> {
    if (typeof subId !== "string" || subId.length === 0 || subId.length > MAX_SUB_ID)
      return this.send(conn, ["NOTICE", "invalid: subscription id must be a 1-64 char string"]);
    const filters = rawFilters.map(parseFilter);
    if (filters.length === 0 || filters.length > MAX_FILTERS || filters.some((f) => f === null))
      return this.send(conn, ["CLOSED", subId, "invalid: malformed filters"]);
    if (!conn.subscriptions.has(subId) && conn.subscriptions.size >= MAX_SUBSCRIPTIONS)
      return this.send(conn, ["CLOSED", subId, "blocked: too many subscriptions"]);

    const valid = filters as NostrFilter[];
    conn.subscriptions.set(subId, valid);
    const stored = await this.deps.query.execute(valid);
    for (const event of stored) this.send(conn, ["EVENT", subId, event]);
    this.send(conn, ["EOSE", subId]);
  }
}
