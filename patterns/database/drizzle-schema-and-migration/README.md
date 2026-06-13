# Pattern — Drizzle schema + migration (Stage 4)

The database layer for the worked example, on PostgreSQL + Drizzle. Framework-agnostic — works the same
under Hono, Express, anything. Fills Stage 4 of the build journey and gives the `users`/`tasks` tables that
the `validated-hono-route` pattern queries.

## Files

- `schema.ts` — `users` + `tasks` tables with the idioms worth learning (uuid PK, owner FK + cascade,
  timestamptz, a string enum, an index on the filtered column, relations, drizzle-zod schemas, inferred types).
- `db.ts` — the Drizzle client (a `pg` Pool reading `DATABASE_URL`).
- `drizzle.config.ts` — drizzle-kit config for generating + running migrations.

## Setup

```bash
pnpm add drizzle-orm drizzle-zod pg
pnpm add -D drizzle-kit @types/pg
```

Put `schema.ts` and `db.ts` in your `server/src/`, `drizzle.config.ts` at the package root.

## The migration workflow

```bash
pnpm drizzle-kit generate   # diff schema.ts → write a .sql migration into ./drizzle
pnpm drizzle-kit migrate    # apply pending migrations to the database
# pnpm drizzle-kit studio   # optional: browse your data in a GUI
```

You change `schema.ts`, run `generate`, commit the generated SQL, run `migrate`. The SQL files are your
schema history — check them in.

## The rules that matter

- **`passwordHash` never leaves the server.** Don't select it into a client response; don't log it. (Auth —
  Stage 5 — fills it.)
- **Index what you filter by.** Every task query filters by `user_id`, so it's indexed.
- **One source of truth.** Types come from `InferSelectModel`/`InferInsertModel` and validation from
  `drizzle-zod` (`createInsertSchema`) — both derived from the table, so they can't drift.

## Provenance & going further

Idioms adapted from **sxpress-api (ISC)**. For a fuller, real multi-tenant schema — workspaces, memberships,
role enums, audit logs, composite unique constraints, many indexes — read the reference copy at
a real multi-tenant schema (kept in the SaaS companion's reference library).


## Related

- Pattern: `../../backend/validated-hono-route/` (the API over these tables — Stage 6).
- Doc: regenerate `docs/data-model.md`'s ER diagram from this schema (Stage 4 documentation substep).
