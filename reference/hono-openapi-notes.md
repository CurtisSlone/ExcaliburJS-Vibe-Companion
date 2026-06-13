# Generating API docs (OpenAPI) from your Hono app

You can auto-generate an OpenAPI spec (and a Swagger UI) **from your route definitions**, so the docs can't
drift from the code. This is the "level-up" referenced by Stage 6 and `docs-templates/api.md`. There are two
routes to it on a Hono backend. For our stack, **lead with Zod.**

## ✅ Recommended for this stack — `@hono/zod-openapi` (Zod, no compiler magic)

You already write Zod schemas to validate requests (see `patterns/backend/validated-hono-route/`). The same
schemas produce the OpenAPI spec — single source of truth, plain `pnpm add`, no build changes.

```ts
import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";

const Task = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
}).openapi("Task");

const app = new OpenAPIHono();

app.openapi(
  createRoute({
    method: "get",
    path: "/tasks",
    responses: { 200: { content: { "application/json": { schema: z.array(Task) } }, description: "Your tasks" } },
  }),
  (c) => c.json(/* ... */),
);

// Serve the spec + a Swagger UI
app.doc("/openapi.json", { openapi: "3.1.0", info: { title: "My API", version: "1.0.0" } });
```

Why it fits: explicit (a beginner can see exactly what each route declares), no compiler transform, and it
reuses the validation you already have. Verify exact API against the official docs (`manifest.json` →
`stack[].docs` → hono).

## ◑ Advanced / optional — Typia-based generation (`hono-typia-openapi`)

[`hono-typia-openapi`](https://github.com/miyaji255/hono-typia-openapi) (MIT) generates OpenAPI by
**statically analyzing your TypeScript types** — you annotate plain interfaces with `typia` tags
(`string & tags.Format<"email">`) and a tool emits the spec. Zero runtime validation cost.

**Why it's not our default:** it requires **Typia's compiler transform via `ts-patch`** — a custom tsconfig
plugin and a patched compiler (`tspc`), instead of plain Vite + `tsc`. That's real friction for a beginner and
"magic" that's hard to debug when it breaks. Reach for it only if you specifically want compile-time-only
validation and you're comfortable with the toolchain.

**The shapes are interchangeable** — same Hono routes, different validator:

```ts
// Typia (needs ts-patch):              // Zod (plain install):
interface User {                        const User = z.object({
  name: string & tags.MaxLength<16>;      name: z.string().max(16),
  age: number & tags.Minimum<3>;          age: z.number().int().min(3),
}                                        });
typiaValidator("json", validate<User>)  zValidator("json", User)
```

## Bottom line

For everything this companion builds: **Zod for validation, `@hono/zod-openapi` when you want generated
docs.** Typia is noted here as the advanced alternative, not the path.

