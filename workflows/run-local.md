# Workflow — Run locally

**Run when:** starting a work session, or to reproduce something the student is seeing.

## Steps

```bash
cp .env.example .env        # first time only; then fill in values
pnpm install                # first time / after dep changes
pnpm db:up                  # Postgres in Docker (docker compose up -d)
pnpm drizzle-kit migrate    # apply migrations to the local DB
pnpm dev                    # web on :5173, server on :3000 (API proxied at /5173/api)
```

## Pass when

- `docker ps` shows the Postgres container running and healthy.
- The server logs "listening on http://localhost:3000".
- `http://localhost:5173` loads the app; `http://localhost:5173/api/health` returns 200 (proxied to the
  server).

## On failure

- **Port in use:** something's already on 3000/5173 — stop it (`lsof -i :3000`) or change the port.
- **DB connection refused:** the container isn't up or `DATABASE_URL` is wrong. `pnpm db:up`, check the URL
  matches `docker-compose.yml` (`postgres://app:app@localhost:5432/app`).
- **Env missing:** the env validator (`snippets/backend/env.ts`) prints exactly which var is missing — set it
  in `.env`.

## Teardown

```bash
pnpm db:down        # stop Postgres (add -v to also wipe the data volume)
```

## Related

- the `foundations/the-workbench` lesson on Skool (the tools), the `hosting-ops` classroom on Skool (what "running" means).
