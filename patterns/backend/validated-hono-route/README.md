# Pattern — Validated, owner-scoped Hono route

A complete CRUD route group for one resource, with the three things every real endpoint needs baked in:

1. **Input validation at the boundary** — Zod schemas reject malformed data before it reaches your logic.
2. **Owner scoping** — every read and write is filtered by the logged-in user's id. A user physically
   cannot touch another user's rows, because the server adds `user_id` to every query. This is the single
   most common thing AI-generated CRUD gets wrong.
3. **A consistent status + error shape** — `201` on create, `404` (not `403`) on a row that isn't yours so
   you don't leak its existence, `204` on delete.

## Files

- `route.ts` — the pattern. Modelled on the todo worked example's `/tasks` contract.
- `adapt.prompt.md` — the prompt to graft it into your project for your own resource.

## The rule that matters most

> `user_id` on a new row is **always** the current authenticated user's id — set by the server, never
> accepted from the client body. Every read is filtered by it too.

If you take one thing from this pattern, take that. It's the difference between "my app has accounts" and
"any user can read everyone's data by changing an id in the URL."

## What you still need to wire

- `db` — your Drizzle instance.
- `tasksTable` (rename to your resource) — your Drizzle schema. See the database lessons / the
  `drizzle-schema-and-migration` pattern (Phase 3).
- `requireUser` — auth middleware that validates the session and sets the user on the context, or 401s.
  ✅ Provided by `../session-auth-better-auth/` (better-auth). Note: it sets `c.var.user`, so the owner id is
  `c.var.user.id` (this pattern's examples use `c.var.userId` — use whichever you wire, just be consistent).

## Related

- Lesson: the `full-stack/backend` lesson on Skool (the API contract and basic auth).
- Snippet: `snippets/frontend/typed-fetch-client.ts` (call this route from React).
- Recipe: `recipes/add-a-resource-end-to-end.md` (this route as one step of a full feature).
