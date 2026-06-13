# Adapt-it prompt — Session auth with better-auth

---

**Prompt:**

> Add email+password session auth to my Hono backend using
> `vibe-companion/patterns/backend/session-auth-better-auth/`.
> - Install `better-auth`, add `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` to my env (and `.env.example`),
>   and validate them.
> - Generate the auth tables with `npx @better-auth/cli generate`, then create and run the migration.
> - Create the `auth` instance with the Drizzle adapter pointed at my `db`.
> - Add the `requireUser` middleware and mount better-auth's `/api/auth/**` catch-all on my app.
> - Protect my existing resource routes with `requireUser`, and make every query scope by `c.var.user.id`.
> - Show me a quick sign-up + sign-in against `/api/auth/sign-up/email` so I can confirm it works.

**What to verify after:**

- Sign-up then sign-in returns a session cookie; `GET /api/auth/get-session` returns the user with the cookie
  and `null` without it.
- A protected route returns **401** with no session and **200** with one.
- Owner scoping holds: a logged-in user only sees their own rows (`c.var.user.id`), and fetching someone
  else's row 404s.
- No password is stored or logged by your code — better-auth owns the `accounts.password` hash.
- `docs/auth.md` (sign-in sequence diagram) regenerated.
