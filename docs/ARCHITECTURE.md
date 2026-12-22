# Architecture

The KitaQuest guild node is a **modular monolith**: one deployable process. Its layers are split so the relay and the API can become separate services later. The web app is a separate package (`web/`) that only talks to the node over HTTP.

## Folder layout (Clean Architecture)

```
src/                        GUILD NODE (backend)
├── models/                 domain layer (pure TS): Nostr events, quests, progression, DTOs
├── usecases/               application layer — depends only on models + ports
│   ├── ports/              EventRepository, EventBus, Crypto, Accounts, Moderation, …
│   ├── accounts/           RegisterAccount, LoginAccount, AuthenticateSession, EnsureAdminAccount, ListAccounts
│   ├── moderation/         ModerationPolicy, ModerationIntake, ListModerationQueue, ReviewQuest
│   ├── commands/           QuestCommands — web-account writes (post, apply, assign, submit, complete, cancel, comment, vote)
│   └── *.ts                PublishEvent, ListQuests, GetQuestDetail, GetAdventurer, … (read models)
├── controllers/server/     HttpController (REST), AccountRoutes, auth middleware, RelayController (NIP-01)
├── infrastructure/server/  SQLite event store, SqliteAppStore (accounts/sessions/moderation),
│                           NodeSecrets (scrypt), KeywordContentScreener, crypto, config, seed
└── server.ts               composition root

web/                        WEB APP (separate package, see web/README.md)
```

### Dependency rule

```
controllers/server ──► usecases ──► usecases/ports ◄── infrastructure/server
                           │
                           └──► models
```

- `models` imports nothing from the app.
- `usecases` never import Express, ws or SQLite.
- `server.ts` is the only place that wires concrete implementations.
- The web app depends on the **HTTP contract only**. It keeps its own copy in `web/src/infrastructure/api/contract.ts`.

## HTTP API (`/api`)

| Area | Endpoints | Auth |
|---|---|---|
| Read | `GET /taverns`, `/quests`, `/quests/:pubkey/:d`, `/adventurers/:pubkey`, `/leaderboard`, `/activity`, `/health` | optional (personalises `myVote`, `viewerApplied`, own pending listings) |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me` | Bearer token |
| Commands | `POST /quests`, `POST /quests/:pubkey/:d/{apply,assign,submit,complete,cancel,comments,vote}` | signed in |
| Admin | `GET /admin/moderation?status=`, `GET /admin/moderation/counts`, `POST /admin/moderation/:pubkey/:d` (`{decision:"approve"}` or `{decision:"reject",reason}`), `GET /admin/accounts` | admin |
| Nostr | `POST /events` (signed event), `ws /relay` | signature |

Errors are `{ "error": "<message>" }` with 400/401/403/404/409.

## Request flows

**Write (web app):** the web app sends `POST /api/quests/:pubkey/:d/apply` with a bearer token. `AuthenticateSession` resolves the account. `QuestCommands` screens the text, builds the Nostr event with the shared model builders and signs it with the account's custodial key. It then hands the event to `PublishEvent`, which checks the guild rules, stores it and broadcasts it on the event bus. Every write path goes through `PublishEvent`, so the rules live in one place.

**Moderation:** `ModerationIntake` listens on the event bus. The first time a quest address appears, it runs the `ContentScreener` and saves a moderation record: *pending*, *rejected* if blocked, or *approved* in `auto` mode for clean content. `ModerationPolicy` is consulted by `ListQuests`, `GetQuestDetail`, `GetActivity` and the commands. Only approved quests are public. Quests from the node and its demo NPCs are trusted. This works for quests posted from any Nostr client, not only the web app.

**Read:** `GET /api/quests` runs `ListQuests` over the in-memory guild read model, filtered by moderation, and returns `QuestCardDTO[]`.

**Interop:** any Nostr client can connect to `ws://host/relay` and use standard `REQ`/`EVENT` messages.

## Scaling path

| Today (monolith) | Later |
|---|---|
| Read models computed in memory from stored events | Persisted projections updated from the event bus |
| `InMemoryEventBus` | Redis or NATS pub/sub, shared by several relay processes |
| SQLite (`node:sqlite`) | Postgres implementation of `EventRepository` |
| One process | Split `RelayController` and `HttpController` into separate services. Both keep using the same use cases and ports. |
| Single guild node | Several nodes syncing over Nostr; the client publishes to each of them |
| Keyword `ContentScreener` | Local AI classifier (e.g. an LLM running on the node) implementing the same port |
| One temporary admin | Role management, several moderators, audit log |
| Custodial keys stored in `app.db` | Encrypt keys at rest, or let advanced users bring their own key (NIP-07) |
