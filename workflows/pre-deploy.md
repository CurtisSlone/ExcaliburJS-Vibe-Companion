# Workflow — Pre-deploy gate

**Run when:** before shipping to the server (before `recipes/deploy-to-a-vps.md`). The full check — don't
deploy on hope.

## The checklist (run each workflow, all must pass)

1. **Build** — [`build.md`](build.md): typecheck + lint + `pnpm -r build` all green.
2. **Test** — [`test.md`](test.md): unit tests + smoke test pass.
3. **Migrations** — [`db-migrate.md`](db-migrate.md): schema migrations generated, committed, and apply cleanly.
4. **Security** — [`security-check.md`](security-check.md): five hygiene checks clean; `pnpm audit --prod` has
   no unaddressed high/critical.
5. **Container** — [`containerize-and-test.md`](containerize-and-test.md): the **production image** builds and
   answers `/api/health` + serves the frontend.
6. **Env** — every var the app needs exists in the production environment (not the image): `DATABASE_URL`,
   `BETTER_AUTH_SECRET` (32+ chars), `BETTER_AUTH_URL`, `PORT`. `.env` is not in the image or git.

## Pass when

All six are green. If any fails, **stop** — fix it, don't ship around it.

## On failure

Report exactly which check failed and the real output. "Deploy blocked: container exits — DATABASE_URL points
at localhost instead of the DB host" is the right kind of answer. Never report "ready to deploy" on a failing
check.

## After it passes

Proceed to `recipes/deploy-to-a-vps.md`, then regenerate `docs/deployment.md`.

## Related

- Lesson: the `hosting-ops` classroom on Skool (deployment, cost, monitoring). The pre-ship hygiene pass also lives in the
  deploy recipe's final step.
