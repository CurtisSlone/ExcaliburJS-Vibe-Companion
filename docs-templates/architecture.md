# Architecture — {{APP_NAME}}

How the pieces fit. Four layers on the opinionated stack.

## System diagram

```mermaid
flowchart TD
    subgraph Client["Browser (client)"]
        UI["React + Vite + Tailwind + TS"]
    end
    subgraph Server["Server"]
        API["Hono + TypeScript API"]
        AUTH["Session auth (requireUser)"]
    end
    DB[("PostgreSQL + Drizzle")]

    UI -->|"fetch /api (typed client, session cookie)"| API
    API --> AUTH
    API -->|"owner-scoped queries"| DB
```

## Run it locally

```bash
pnpm install
docker compose up -d        # local Postgres
pnpm db:migrate             # apply Drizzle migrations
pnpm dev                    # frontend + backend
```

Health check: `GET /api/health` → `200`.

## Component & data flow *(appended at Stage 7)*

```mermaid
flowchart TD
    App --> {{ResourceList}}
    App --> {{ResourceForm}}
    {{ResourceList}} -->|api.get| API["/api/{{resource}}"]
    {{ResourceForm}} -->|api.post| API
```

## Project structure

- `src/` — {{frontend entry}}
- `server/` — {{Hono app}}
- `src/schema.ts` — Drizzle schema
- `docs/` — this living documentation

> Diagram regenerated from the project structure. Source of truth: the code.
