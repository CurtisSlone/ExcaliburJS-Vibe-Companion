# Adapt-it prompt — Drizzle schema + migration

---

**Prompt:**

> Set up my database layer using `vibe-companion/patterns/database/drizzle-schema-and-migration/` as the
> template, for my resource: `<RESOURCE>` with fields `<list fields + types>`.
> - Keep the `users` table; replace `tasks` with my resource (or add mine alongside).
> - Every row a user owns gets a `user_id` FK with `onDelete: "cascade"`, and an index on it.
> - Use `timestamptz` defaults for `created_at`/`updated_at`, a uuid `defaultRandom` primary key, and a
>   string `enum` column if any field is a fixed set of values.
> - Derive the Zod schemas with `drizzle-zod` and the types with `InferSelectModel`/`InferInsertModel` —
>   don't hand-write either.
> - Install deps (`drizzle-orm drizzle-zod pg`, `-D drizzle-kit @types/pg`), add the config, then generate
>   and run the first migration.

**What to verify after:**

- `pnpm drizzle-kit generate` produces a `.sql` file under `./drizzle`, and `migrate` applies it cleanly to
  local Postgres.
- The owner FK exists and is indexed; `passwordHash` (or any secret column) is never selected into a client
  response.
- Types flow: a handler using `Task`/`NewTask` typechecks against the real columns.
- The ER diagram in `docs/data-model.md` was regenerated from the real schema.
