# Workflows — operational runbooks the companion runs

These are the **technical procedures** the companion executes inside the student's project: build, test, run
in containers, security-check, migrate, and the gates before committing/deploying. They're concrete (real
commands for this stack), with explicit pass/fail and what to do on failure.

**Recipes vs. workflows:** `recipes/` *build* the app (idea → deploy). `workflows/` *operate* it — the things
you run over and over while building. The journey's per-stage "Verify" steps lean on these.

| Workflow | Run it when |
|---|---|
| [`build.md`](build.md) | After code changes — typecheck + lint + build, before claiming "done" |
| [`test.md`](test.md) | After a feature/fix — run tests + a smoke test |
| [`run-local.md`](run-local.md) | Start the app locally (Postgres + dev servers) and confirm it's up |
| [`containerize-and-test.md`](containerize-and-test.md) | Build the production image and test it in a container before deploy |
| [`security-check.md`](security-check.md) | Before deploy, before committing secrets-adjacent changes, on request |
| [`db-migrate.md`](db-migrate.md) | After changing `schema.ts` — generate + apply migrations |
| [`pre-commit.md`](pre-commit.md) | Before every commit — the gate (typecheck + lint + secrets) |
| [`pre-deploy.md`](pre-deploy.md) | Before shipping — full check (build + test + security + container) |
| [`verify-change.md`](verify-change.md) | After any change — actually run it and observe it works |
| [`self-correct.md`](self-correct.md) | A companion step failed — diagnose, fix in the right place, record |
| [`rollback.md`](rollback.md) | Fixes are spiralling — undo to a known-good state and reassess |
| [`report-companion-issue.md`](report-companion-issue.md) | A companion file was wrong — log it + flag upstream |

## How the companion uses these

- **Don't claim "done" without running the relevant workflow.** Built a feature? Run `build.md` then
  `verify-change.md`. Changed the schema? Run `db-migrate.md`. (See `../CLAUDE.md` rule 7.)
- **Run, read the output, act.** If a step fails, fix it or surface the real error — never report success on a
  failing build/test.
- **Scope to Free.** These are hygiene-and-correctness workflows. Deep CI/CD pipelines, SAST suites, load
  testing, and the like are Premium (`production-engineering`).

## Assumed scripts

The scaffold's `package.json` provides `dev`, `build`, `typecheck`, `db:up`, `db:down`. Workflows also use
`pnpm biome check`, `pnpm vitest`, `docker compose`, and `drizzle-kit`. Where a script is missing, the
workflow says to add it.
