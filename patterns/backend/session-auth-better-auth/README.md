# Pattern — Session auth with better-auth (Stage 5)

Email + password sign-up/sign-in with sessions stored in **your own Postgres** (via Drizzle). No third-party
auth service, no hand-rolled JWT. This provides the **`requireUser`** middleware that the
`validated-hono-route` pattern depends on — build this before the API stage.

Why better-auth: it's the school's `stack.md` auth candidate, it's Drizzle-native, and the wiring is small
and readable. It does the things you must not get wrong yourself (password hashing, session tokens, expiry).

## Files

- `auth.ts` — the better-auth instance (Drizzle adapter, email+password on).
- `auth-schema.ts` — the Drizzle tables better-auth uses (`users`, `sessions`, `accounts`, `verifications`).
- `require-user.ts` — the Hono middleware that protects routes and puts the user on `c.var.user`.

## Setup

```bash
pnpm add better-auth
# generate the auth tables (keeps them in sync with your better-auth version):
npx @better-auth/cli generate
pnpm drizzle-kit generate && pnpm drizzle-kit migrate
```

Env (validate these in your config — see `snippets/backend/env` if present):

```
BETTER_AUTH_SECRET=<32+ random chars>
BETTER_AUTH_URL=http://localhost:3000
```

## Mount it on Hono

better-auth handles its own routes; give it a catch-all, then protect your routes with `requireUser`:

```ts
import { Hono } from "hono";
import { auth } from "./auth";
import { requireUser, type AuthVariables } from "./require-user";

const app = new Hono<{ Variables: AuthVariables }>();

// better-auth owns /api/auth/** (sign-up, sign-in, sign-out, get-session)
app.on(["POST", "GET"], "/api/auth/**", (c) => auth.handler(c.req.raw));

// your protected routes
app.use("/api/tasks/*", requireUser);
// app.route("/api/tasks", tasks)   // from validated-hono-route, scoped by c.var.user.id
```

## The rules that matter

- **You never touch password hashing or session tokens** — better-auth does it. Don't store passwords
  yourself; don't put secrets in JWTs you sign by hand.
- **`requireUser` is the gate.** Every owner-scoped route goes behind it; the owner is `c.var.user.id`.
- **Sessions live in your DB** (the `sessions` table) — durable, revocable, one extra query per request.

## Frontend

better-auth ships a typed client (`createAuthClient` from `better-auth/react`) — `authClient.signUp.email(...)`,
`signIn.email(...)`, `useSession()`. Or just POST to `/api/auth/sign-in/email`. Wire it with the
`typed-fetch-client` snippet's `credentials: "include"` so the session cookie flows.

## Provenance & scope

Integration shape informed by **ts-backend-harness** (Hono + better-auth + Drizzle); code here is original,
following better-auth's documented API. Email+password
is the Free path. OAuth/social, 2FA, and RBAC are better-auth plugins — past Free scope (Premium `advanced-auth`).

## Related

- `../validated-hono-route/` — the owner-scoped API that sits behind `requireUser` (Stage 6).
- `../../database/drizzle-schema-and-migration/` — your `users`/`tasks` tables (Stage 4).
- Doc: regenerate `docs/auth.md` (the sign-in sequence diagram) at this stage.
