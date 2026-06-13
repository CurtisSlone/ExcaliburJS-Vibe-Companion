# Workflow — Test (unit + smoke)

**Run when:** after building a feature or fixing a bug, and in pre-deploy.

## Steps

```bash
# Unit/integration tests (Vitest). If there's no test script yet:
#   pnpm add -D vitest  &&  add "test": "vitest run" to package.json
pnpm test

# Smoke test: is the app actually up and answering?
pnpm db:up          # Postgres in Docker
pnpm dev &          # start servers (or run in another terminal)
sleep 2
curl -fsS http://localhost:3000/api/health   # expect {"status":"ok"}
```

## Pass when

- `pnpm test` exits 0 (or there are no tests yet — then at least the smoke test passes).
- `/api/health` returns 200 with the expected body.
- For a new endpoint: a quick `curl` against it returns the expected status (200/201, 401 unauth, 400 bad
  input, 404 not-yours).

## On failure

- **Test failure:** read which assertion failed. Fix the code if the test is right; fix the test only if the
  behavior genuinely changed on purpose.
- **Health check fails:** the server didn't start — check the dev output for the real error (bad env, DB not
  up, port in use).
- Don't delete or skip a failing test to make the suite green. Surface it.

## What to test (Free scope)

The high-value cases, not 100% coverage: auth (wrong password rejected, 401 without session), owner-scoping
(can't read someone else's row → 404), validation (bad input → 400). Mirrors the verify checklists in the
backend patterns.

## Related

- Pattern verify checklists: `patterns/backend/*/adapt.prompt.md`.
- `verify-change.md` for manual confirmation in the browser.
