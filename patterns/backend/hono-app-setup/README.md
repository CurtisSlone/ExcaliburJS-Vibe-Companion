# Pattern — Hono app setup (the front door)

The entry file for your Hono backend: middleware order, a health check, mount points for auth and feature
routes, a 404, and **one global error handler** that turns any thrown error into clean JSON. Common practice,
authored for the stack. Replaces/extends the bare `server/src/index.ts` the scaffold generates.

## Why one error handler

Without it, every handler needs its own try/catch and they drift — some leak stack traces, some return HTML,
some 500 with no body. With `app.onError`, you throw an `HTTPException` (or anything) and get **one
consistent JSON shape and status**. Unexpected errors get logged server-side and return a generic message —
you never leak internals to the client.

```ts
import { HTTPException } from "hono/http-exception";
// in any handler:
if (!task) throw new HTTPException(404, { message: "not_found" });
```

## Middleware order matters

`app.use` runs in the order added. Logger first (so it sees everything), then auth on protected groups, then
your routes. The `notFound` and `onError` go last — they're the catch-alls.

## Files

- `app.ts` — the entry. Wires the health check, the (commented) auth + feature mounts, the 404, the error
  handler, prod static serving, and `serve()`.
- Pairs with `../../../snippets/backend/env.ts` (validated env) — `app.ts` imports `env`, never `process.env`.

## Related

- `../session-auth-better-auth/` — mount `/api/auth/**` and `requireUser` here (Stage 5).
- `../validated-hono-route/` — your feature routes mounted here (Stage 6).
- The scaffold (`scaffold/scaffold-skeleton.sh`) generates a minimal version of this; adopt this pattern when
  you add auth + real error handling.
