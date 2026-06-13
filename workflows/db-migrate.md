# Workflow — Database migrations

**Run when:** any time you change `schema.ts` (add/alter a table or column).

## Steps

```bash
pnpm drizzle-kit generate     # diff schema.ts → write a new .sql migration into ./drizzle
# read the generated SQL before applying it — know what's about to run
pnpm drizzle-kit migrate      # apply pending migrations to the database
```

Other operations:

```bash
pnpm drizzle-kit studio       # browse/edit data in a GUI
# reset local DB (DESTRUCTIVE — local only):
pnpm db:down -v && pnpm db:up && pnpm drizzle-kit migrate
```

## Pass when

- `generate` produces a `.sql` file under `./drizzle` whose contents match your intent (read it).
- `migrate` applies cleanly with no errors.
- The app still typechecks against the new schema (inferred types updated).
- `docs/data-model.md` ER diagram regenerated from the new `schema.ts`.

## On failure

- **Migration won't apply:** read the SQL error. Common: a `NOT NULL` column added to a table with existing
  rows and no default — add a default or make it nullable, regenerate.
- **Destructive change detected** (drop column/table): make sure that's intended. Drizzle will do what the
  schema says — there's no undo on real data.
- **Drift** (DB doesn't match migrations): on local, reset (above). Never hand-edit the DB to match; change
  `schema.ts` and regenerate so the schema stays the single source of truth.

## Rules

- `schema.ts` is the source of truth. Don't hand-write DDL; generate it.
- Commit the generated `.sql` files — they're your schema history.
- Run migrations in production as a deploy step (see `recipes/deploy-to-a-vps.md`), against the prod DB.

## Related

- Pattern: `patterns/database/drizzle-schema-and-migration/`. Lesson: the `full-stack/databases` lesson on Skool.
