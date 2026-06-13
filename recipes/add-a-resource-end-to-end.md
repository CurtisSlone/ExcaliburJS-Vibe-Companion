# Recipe — Add a resource end to end (DB → API → UI)

A design playbook for adding one new resource to your app across all four layers, on the opinionated stack.
This is the spine of almost every feature. Do it in this order — each step builds on the last.

> **Example used here:** adding a `Note` resource (a user's private notes). Swap in your own resource and
> fields as you go.

## Before you start

- Know your resource's **nouns and fields** (the *what*) and its **owner rule** (who can touch it). For
  almost everything in a single-user-data app: *a user only ever sees and edits their own rows.*
- Have the lesson context loaded if the concept is fuzzy: the `full-stack` classroom on Skool.

## Step 1 — Database: schema + migration

Define the table and generate a migration. The owner foreign key (`user_id`) is the load-bearing field.

- **Lesson (why):** the `full-stack/databases` lesson on Skool — relational basics, schema design, migrations.
- **Pattern (how):** `patterns/database/drizzle-schema-and-migration/` *(Phase 3 — until then, ask the
  assistant to model the table on the `User`/`Task` shape in the school's todo example: UUID `id`,
  `user_id` FK, your fields, `created_at` / `updated_at` timestamps).*
- **Verify:** the migration runs cleanly against local Postgres; the table has a `user_id` foreign key.

## Step 2 — API: a validated, owner-scoped route

Add the CRUD endpoints. Validation at the boundary; every query scoped to the logged-in user.

- **Pattern (how):** `patterns/backend/validated-hono-route/` — use its `adapt.prompt.md`.
- **Lesson (why):** the `full-stack/backend` lesson on Skool — the API contract and basic auth.
- **Verify:** `user_id` is set from the session (never the body); fetching another user's row returns `404`;
  bad input returns `400`.

## Step 3 — Frontend: call the API

Wire React to the new endpoints with the typed client, so parsing and errors are handled in one place.

- **Snippet (how):** `snippets/frontend/typed-fetch-client.ts` — use its `*.prompt.md` to graft it in.
- **Lesson (why):** the `full-stack/frontend` lesson on Skool (state and data flow) and
  `module-03-backend/` (wiring frontend to backend).
- **Verify:** the list loads for the logged-in user; a 401 sends them to login; create/update refresh the UI.

## Step 4 — UI: the components

Build the minimum UI: a list, a create form, and edit/delete affordances. Keep state local until it needs
to be shared (`useState` first, Context only when two distant components need the same data).

- **Lesson (why):** the `full-stack/frontend` lesson on Skool — components, state, props.
- **Verify:** empty state renders; the form validates the same required fields the API does; optimistic or
  post-response refresh, your call — just be consistent.

## When this gets hard

If your resource involves the AI doing something non-trivial — classifying a note, extracting structured
data — you'll hit the Free-tier ceiling: the model's output is *mostly* right but not reliable enough to
build on. That's expected, and it's not your bug. The honest fix (constraining and validating what the model
emits) is **Premium's action chain pattern** — see the `ai-infra-basics` classroom on Skool for where that wall is, and
why prompts alone don't get you past it.
