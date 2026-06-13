# Adapt-it prompt — Validated, owner-scoped Hono route

---

**Prompt:**

> Using `vibe-companion/patterns/backend/validated-hono-route/route.ts` as the template, generate a CRUD
> route group for my `<RESOURCE>` resource (fields: `<list your fields and types>`).
> - Match my project's real imports: find my Drizzle `db` instance, my schema table for this resource, and
>   my auth middleware. If any of those don't exist yet, tell me before generating — don't invent them.
> - Keep the three guarantees intact: Zod validation on POST/PATCH, every query scoped by the logged-in
>   user's id, and the `201` / `404-not-403` / `204` status shape.
> - Set `user_id` from the session on create. Do NOT read it from the request body.
> - Mount it on my app and show me the line that does so.

**What to verify after:**

- **Owner scoping holds on every route** — LIST, READ-ONE, UPDATE, and DELETE all filter by `user_id`. Try
  fetching another user's row by id; you should get `404`.
- **`user_id` is never read from the client.** Search the handler — it should come from the session only.
- **Validation actually rejects bad input** — send an empty `title` (or your required field); you should get
  a 400, not a row.
- **The schema and table names match your real Drizzle schema**, not the `task` placeholder.
