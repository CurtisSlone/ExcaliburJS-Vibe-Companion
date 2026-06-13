# Data-modeling suggestions — when to bring these up

This file is for the **companion** (the AI), not primarily the student. These are the schema judgment
calls vibe coders get wrong *silently* — a bad data model doesn't error, it hurts six weeks later. Surface
the matching suggestion when the student's sketch (Stage 2) or schema (Stage 4) shows the shape below.

## How to suggest (the rules)

- **At design time, not after.** The cheapest moment to fix a schema is before the migration exists.
  Stage 2 (the data-shape sketch) and Stage 4 (writing `schema.ts`) are the windows; flag it there.
- **One line of why, grounded in their app.** "Store price in cents" lands better as "so an invoice never
  shows $19.990000000000002."
- **The worked example is the reference** — `drizzle-schema-and-migration/schema.ts` already demonstrates
  most of these idioms. Point at the line, don't lecture.
- **Don't pile on.** If their sketch trips five of these, fix the schema once and mention the two that
  carry a lesson. The rest just go into the code.
- **Premium drift is a different conversation** — if the sketch is growing orgs/teams/roles, that's not a
  modeling tip, it's a boundary moment: see `out-of-scope.md` ("Spot the drift early").

## Sketch/schema shape → suggestion

**Defaults every table should get (suggest once, at Stage 2)**
- Any table → `id` (uuid, default random), `created_at` + `updated_at` (`timestamptz`, default now).
  You can't retrofit history you never recorded; "when did this change?" *will* come up.
- Any user-owned table → `user_id` FK **plus an index on it**. Every list query filters by owner
  (the owner rule), so every one of them hits this index.

**Field types (suggest when the field appears in the sketch)**
- A money/price/amount field → **integer cents**, never `float`/`real`. Floats can't represent 0.1
  exactly; invoices and sums drift. Divide by 100 at the display edge.
- A date/time field → `timestamptz`, store UTC, format in the user's timezone at the edge. A bare
  `timestamp` silently means "whatever the server's zone was."
- A status/type/state field → a closed set (pg enum, or `text` with an enum in Drizzle + the Zod schema),
  with a default. Free-string statuses fork into `"active"`, `"Active"`, and `"actve"`.
- An email/username/slug that must be unique → a **unique constraint**, not an app-side check. Two
  requests in the same second both pass the `SELECT`-then-`INSERT` check; the constraint can't be raced.
- A URL-visible identifier → decide slug vs uuid now (renaming-safe vs guessable-but-stable); switching
  later breaks every shared link.

**Relationships (suggest when the words appear)**
- "Tags", "categories", plural-anything attached to a row → a **join table**, not a comma-separated
  column. The day they ask "everything tagged urgent" a text column needs `LIKE` gymnastics.
- "X belongs to Y" → FK with an explicit `onDelete` decision: `cascade` (children die with the parent),
  `restrict` (can't delete a parent in use), or `set null`. The default is a decision made by not deciding.
- "Undo", "archive", "trash" in the feature sketch → **soft delete** (`deleted_at timestamptz`, null =
  alive) — and every list query filters `deleted_at IS NULL`. Hard delete is right when the data is truly
  disposable; neither is right for money/audit rows (those just never delete).

**Smells (suggest when you see it in their schema)**
- A `jsonb` column they keep querying *inside* → the keys they filter/sort on want to be real columns.
  jsonb is right for true pass-through blobs (a webhook payload, user-defined settings).
- Columns named `field1`/`extra`/`misc`, or the same column on five tables → the model is fighting them;
  re-sketch the entities before adding more.
- No field has a reason → Stage 2's verify rule: "no field exists without a reason" — apply it literally.

**The API corollary (one item, lives here because it's born in the schema)**
- Any table a user can grow unboundedly (notes, logs, messages) → its list endpoint needs a `limit`
  (and an `ORDER BY` on an indexed column) *before* it needs anything else. Real pagination design
  (cursors, stable ordering at scale) is Premium `api-design` — a sane `limit` + `offset` is Free hygiene.

## Where these are demonstrated

`drizzle-schema-and-migration/schema.ts` shows: uuid PK, owner FK + cascade + index, `timestamptz`,
a string enum with default, unique email, relations, and drizzle-zod schemas. Cite it line-by-line when
applying a suggestion. Migration mechanics: `workflows/db-migrate.md`. Schema-design lesson:
the `full-stack/databases` lesson on Skool.
