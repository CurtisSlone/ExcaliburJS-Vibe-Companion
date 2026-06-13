# Adapt-it prompt — Typed fetch client

Run this with your assistant to graft `typed-fetch-client.ts` into your app cleanly instead of pasting it
blind.

---

**Prompt:**

> Add the typed fetch client from `vibe-companion/snippets/frontend/typed-fetch-client.ts` to my project.
> - Put it at `src/lib/api.ts` (or wherever my other utilities live — check first).
> - Point `BASE_URL` at how *this* project configures its API URL. Look for an existing env var; if there
>   isn't one, set up `VITE_API_URL` and add it to `.env.example`.
> - Match my existing error-handling style. If I already catch API errors a certain way, keep that shape.
> - If I already have a fetch helper, don't duplicate it — fold the missing pieces (typed returns,
>   centralised error handling, `credentials: "include"`) into the one I have.
> - Then update one existing call site to use it, so I can see the before/after.

**What to verify after:**

- It sends the session cookie (`credentials: "include"`) — otherwise authed requests will 401.
- A failing request throws `ApiError` with a usable `status`, and at least one call site handles 401.
- The env var actually resolves in dev (`import.meta.env.VITE_API_URL` is defined, or the `/api` fallback is
  what you want).
