# Workflow — Pre-commit gate

**Run when:** before every `git commit`. The cheap checks that stop broken/unsafe code from entering history.

## Steps

```bash
pnpm typecheck                                    # no type errors
pnpm biome check --write                          # lint + auto-format (re-stage changed files after)
git check-ignore .env >/dev/null && echo "env ignored ✓" || echo "STOP: .env not ignored"

# Secret scan of what you're about to commit. gitleaks if available, else grep.
if command -v gitleaks >/dev/null; then
  gitleaks protect --staged --no-banner && echo "no secrets staged ✓" || echo "STOP: secret in staged diff"
else
  git diff --cached -U0 | grep -iE '(API_KEY|SECRET|PASSWORD|TOKEN|sk-[a-zA-Z0-9]{20,}|dop_v1_|AKIA[0-9A-Z]{16})' \
    && echo "STOP: possible secret in staged diff" || echo "no secrets staged ✓"
fi
```

## Pass when

- Typecheck clean, Biome clean (after auto-format), and **no secret in the staged diff**.

## On failure

- **Type/lint:** fix before committing — don't commit red.
- **Secret in staged diff:** unstage it, move it to `.env` (gitignored), and if it was ever pushed, **rotate
  it**. This is a hard stop.

## Make it automatic (optional)

This can run on its own via a git hook so you can't forget. The school keeps tooling light, so a tiny hook is
fine:

```bash
# .husky/pre-commit  (after: pnpm add -D husky && pnpm husky init)
pnpm typecheck && pnpm biome check
```

## Related

- `build.md` (the fuller build), `security-check.md` (the deeper secrets/audit pass before deploy).
- Lesson: the `foundations/git` lesson on Skool (the daily loop).
