# Workflow — Build (typecheck + lint + compile)

**Run when:** after any code change, before reporting a feature "done", and as part of pre-commit/pre-deploy.

## Steps

```bash
pnpm install            # if deps changed
pnpm typecheck          # tsc --noEmit across the workspace — catches type errors
pnpm biome check        # lint + format check (add --write to auto-fix)
pnpm -r build           # compile web (→ web/dist) and server (→ server/dist)
```

## Pass when

- `typecheck` exits 0 — no type errors.
- `biome check` exits 0 — no lint errors (formatting differences are auto-fixable with `--write`).
- `build` exits 0 — both `web/dist` and `server/dist` are produced.

## On failure

- **Type error:** read it, fix the types at the source — don't paper over with `any` or `// @ts-ignore`. A
  type error is usually a real bug the compiler caught for free.
- **Lint error:** `pnpm biome check --write` fixes formatting/auto-fixable rules; fix the rest by hand.
- **Build error:** read the first error (later ones often cascade from it). Common causes: a bad import path,
  a missing dependency (`pnpm add` it), or an env var read at build time that isn't set.
- **Never** report "done" while any of these fail.

## Related

- Lesson: the `foundations/debugging` lesson on Skool (when fixes spiral, the bug is structural).
- Next: `test.md`, then `verify-change.md`.
