# KitaQuest Web

A marketplace-style React web app for a KitaQuest guild node.

- **UI:** [Radix UI Themes](https://www.radix-ui.com/themes) + Radix Icons
- **Server state:** TanStack Query
- **Client state:** Zustand (session only)
- **Routing:** react-router
- **Validation:** zod (domain rules)

It is a **separate package**. It talks to the backend only over HTTP and imports nothing from `../src`.

```bash
npm install
npm run dev        # http://localhost:5173, proxies /api → KQ_API_PROXY (default http://localhost:3000)
npm test           # domain rule tests
npm run build      # → dist/
```

If the backend is on another host, set `VITE_API_URL=https://node.example.com` and allow the web app's origin on the node with `KQ_CORS_ORIGINS`.

## Navigation

| URL | Page | Who |
|---|---|---|
| `/` | Home: categories, top rewards, recently listed, top adventurers | everyone |
| `/search?q=&category=&status=&sort=` | Search results with a filter sidebar | everyone |
| `/quest/:giverId/:slug` | Listing page: reward, actions, description, applicants, Q&A | everyone |
| `/u/:id` | Public profile | everyone |
| `/login`, `/register` | Sign in / create an account (`?next=` returns you to where you were) | guests |
| `/sell` | Post a quest | signed in |
| `/my` | My KitaQuest: my listings (with moderation status) and my jobs | signed in |
| `/admin` | Moderation queue (pending / approved / rejected) and accounts | admin |

The header always shows the same three things: account links (top bar), search (main bar) and the category strip.

## Architecture

### Layers (Clean Architecture)

```
src/
├── domain/            ENTERPRISE RULES: pure TS, no React, no fetch
│   ├── entities/      Quest, Person, Category, Account/Session, Adventurer, Moderation
│   ├── rules/         questDraft (zod + reward caps), accountRules, questRules (role → allowed actions)
│   ├── repositories/  PORTS: AuthRepository, QuestRepository, CategoryRepository, AdventurerRepository, ModerationRepository
│   └── errors.ts      ValidationError, RequestError
│
├── application/       USE CASES: validate with domain rules, then call ports
│   └── use-cases/     auth, quests, catalog, moderation  →  createUseCases(repositories)
│
├── infrastructure/    ADAPTERS for the ports
│   ├── http/          HttpClient (fetch, bearer token, error mapping)
│   ├── api/           contract.ts (backend DTOs, the ONLY copy) + mappers.ts (DTO ⇄ entity)
│   └── repositories/  Http*Repository implementations
│
├── presentation/      REACT
│   ├── di/            UseCasesContext: the presentation layer receives use cases, never builds them
│   ├── data/          TanStack Query gateways: queries.ts, mutations.ts, queryKeys.ts
│   ├── stores/        Zustand: sessionStore (persisted token + account)
│   ├── routes.ts      every path + typed link builders
│   ├── shared/        ui/ (leaf components), quest/ (QuestTile, QuestRow), layout/ (AppLayout, SiteHeader, guards), lib/, hooks/
│   └── features/      one folder per feature: home, search, quest, sell, auth, account, profile, admin, not-found
│
├── app/               COMPOSITION ROOT
│   ├── di/container.ts       picks concrete adapters (HTTP) + QueryClient
│   ├── providers/            Theme, QueryClientProvider, UseCasesProvider
│   └── router/router.tsx     route table + guards
└── main.tsx
```

**Dependency rule:** `presentation → application → domain ← infrastructure`, wired only in `app/`.
No React component calls `fetch`. No use case knows about React. No file outside `infrastructure/api` knows the backend's JSON shapes.

**Decoupling from the backend:** to move to a different backend (for example GraphQL, Supabase or a mock), write new classes that implement the five repository ports and swap `createHttpRepositories` in `app/di/container.ts`. Nothing else changes.

### Pages follow MVP (Model–View–Presenter)

```
features/quest/QuestPage/
├── QuestPage.presenter.ts   Presenter: reads route params, calls the model (TanStack Query gateways → use cases),
│                            returns a plain view model (data + intents)
├── QuestPage.view.tsx       View: passive; renders the view model, has no hooks that fetch
└── index.tsx                binds them: <QuestPageView {...useQuestPresenter()} />
```

- **Model:** domain entities + application use cases, reached through `presentation/data`
- **View:** `*.view.tsx`, props in and JSX out, so it's easy to preview or test with fake view models
- **Presenter:** `use*Presenter()`, all page logic, no JSX

### Interactive components follow PAC (Presentation–Abstraction–Control)

Each interactive component is a PAC **agent** with three parts:

```
features/quest/components/QuestActionPanel/
├── QuestActionPanel.abstraction.ts   A: the data and operations it needs (store selectors, queries, mutations, domain rules)
├── QuestActionPanel.control.ts       C: mediates between A and P: local UI state (dialogs, form fields) and handlers
├── QuestActionPanel.presentation.tsx P: pure markup (Radix components), receives everything as props
└── index.tsx                         the agent: <Presentation {...useControl(props)} />
```

Agents nest into a hierarchy. A page (top-level agent, whose control is its MVP presenter) contains agents like `QuestActionPanel`, `ApplicantsPanel` and `QuestionsPanel`. These only exchange data through their control layer. Current agents:

| Agent | Abstraction | Control |
|---|---|---|
| `SiteHeader` | session + categories | search submit, sign-out |
| `FilterSidebar` | URL filters + categories | writes filters to the URL |
| `QuestActionPanel` | role, allowed actions, quest mutations | dialogs, forms, votes |
| `ApplicantsPanel` | applications, assign mutation | "Choose" an applicant |
| `QuestionsPanel` | comments, comment mutation | threading, reply composer |
| `ModerationQueue` | queue by status, approve/reject | reject-reason dialog, busy state |

Leaf components (`shared/ui`, `QuestTile`, `QuestRow`, `AccountsTable`) are presentation only. Giving them a PAC triad would add nothing.

### State

- **Server state** (quests, categories, profiles, moderation) lives in TanStack Query. The viewer's id is part of the query keys, so data refetches on sign-in and sign-out. Mutations invalidate the queries they affect.
- **Client state** is only the session, kept in Zustand and persisted to localStorage. A 401 from the API clears it.
- **URL state:** search filters, account and admin tabs. Pages can be shared and the back button works.

### Adding a feature (checklist)

1. **Domain:** add or extend entities and rules, and add methods to a repository port.
2. **Infrastructure:** add the DTO to `api/contract.ts`, map it in `api/mappers.ts`, implement it in `Http*Repository`.
3. **Application:** add the use case (validate, then call the port).
4. **Presentation:** add a query or mutation in `data/`, then a page (`presenter` + `view` + `index`) or a PAC agent.
5. **Routing:** add a path in `presentation/routes.ts` and the route in `app/router/router.tsx`.

## Moderation (admin)

New listings stay **pending** until an admin approves them on `/admin`. The quest giver sees the status on the listing page and in **My KitaQuest**. Rejections show the admin's reason.

The backend pre-screens text automatically: adult content is blocked, and political or inappropriate content is flagged. That screener is a backend port, so swapping in a local AI agent later needs no change in this app.
