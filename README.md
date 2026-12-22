# KitaQuest

An open, Nostr-based **adventurer guild** for real life. Neighbours post quests (errands, repairs, tutoring, moving…) in categories. Adventurers browse the board like an online marketplace, ask questions and apply. After doing the job in person they submit proof, and the quest giver confirms completion. The adventurer then earns **XP, levels, rank (F→S), reputation** and, optionally, a real-world reward paid directly between the two people.

The repository has two independent parts:

| Part | Folder | What it is |
|---|---|---|
| **Guild node** (backend) | `src/` | Express API + Nostr relay + SQLite. Holds accounts, moderation and the event store. |
| **Web app** (frontend) | `web/` | React SPA (Radix UI, Zustand, TanStack Query). Talks to the node **only over HTTP** — it has its own `package.json` and imports nothing from `src/`. |

## Quick start

```bash
npm install && npm run install:web
npm run dev          # API + relay on :3000, web app on http://localhost:5173
```

The first start creates `data/kitaquest.db` (events), `data/app.db` (accounts, sessions, moderation), a node key, five default categories and some demo quests.

**Temporary admin:** `admin` / `admin12345` (development default; set `KQ_ADMIN_USERNAME` / `KQ_ADMIN_PASSWORD`). Sign in, then open **Admin** in the header to approve or reject listings.

| Script | What it does |
|---|---|
| `npm run dev` | Server (tsx watch) + web dev server with an `/api` proxy |
| `npm test` | Backend unit tests (`npm --prefix web test` for the web app) |
| `npm run typecheck` | Type-checks the backend and the web app |
| `npm run build` | Bundles the server (`dist/server`) and the SPA (`web/dist`) |
| `npm start` | Production: one process serves the SPA, `/api` and `/relay` |

Docker: `docker compose up --build`, then open http://localhost:3000.

## Accounts & moderation

- **Register / sign in** with a username and password. The node creates a Nostr identity for each account and signs events for it (custodial). The browser never handles keys.
- **Every new listing starts as _pending_**. Only its author and admins can see it until an admin approves it. Admins can reject it with a reason, or take down an approved listing later.
- An **automated screener** (`ContentScreener` port) checks each listing and comment first. Right now it's a keyword list (`KeywordContentScreener`): it blocks adult content outright and flags political or inappropriate content for the admin. A local AI agent can replace it later by implementing the same port. Use `KQ_MODERATION_MODE=auto` to let clean listings go live without review.

## Configuration

| Env var | Default | Purpose |
|---|---|---|
| `PORT` / `HOST` | `3000` / `0.0.0.0` | Listen address |
| `KQ_DATA_DIR` | `./data` | SQLite databases and node keys |
| `KQ_SEED_DEMO` | `true` | Seed demo NPCs and quests into an empty node |
| `KQ_CLIENT_DIR` | `web/dist` | Built SPA served in production |
| `KQ_LOG_LEVEL` | `info` | `debug` \| `info` \| `warn` \| `error` |
| `KQ_ADMIN_USERNAME` / `KQ_ADMIN_PASSWORD` | `admin` / `admin12345` (dev) | Temporary admin account, created on first start. In production a random password is generated and logged if none is set. |
| `KQ_MODERATION_MODE` | `manual` | `manual`: every new quest waits for an admin. `auto`: quests the screener allows go live at once. |
| `KQ_CORS_ORIGINS` | — | Comma-separated origins allowed to call `/api` (needed when the web app is hosted on another domain) |
| `KQ_SESSION_TTL_DAYS` | `30` | Session lifetime |

Web app (`web/.env`): `VITE_API_URL` is the node's origin when it's hosted separately (empty means same origin). `KQ_API_PROXY` is the dev proxy target.

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): backend layers, API and request flows
- [web/README.md](web/README.md): web app architecture (Clean Architecture, MVP pages, PAC components)
- [docs/PROTOCOL.md](docs/PROTOCOL.md): Nostr event formats

## License

AGPL-3.0-or-later
