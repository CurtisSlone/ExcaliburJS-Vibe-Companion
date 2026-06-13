# Workflow — Self-correct (when companion guidance fails)

**Run when:** a step the companion provided — a scaffold command, a recipe step, a snippet, a pattern — fails
in the student's real environment (won't build, errors at runtime, wrong behavior).

The companion is a starting point, not gospel. Tools change, the student's repo diverges, and some files may
simply be wrong. When that happens, **diagnose, fix it in the right place, verify, and record it** — don't
just report the failure, and don't paper over it.

## Step 1 — Diagnose (get the REAL error, no guessing)

- Reproduce it. Read the actual error/stack — first error, not the cascade after it. (`workflows/build.md`,
  the dev/container logs.)
- State the failure in one line: *what was expected, what happened, where.*
- If you've already tried 2+ fixes and each broke something new → you're spiralling. Stop and go to
  `workflows/rollback.md` before doing more damage. (the `foundations/debugging` lesson on Skool.)

## Step 2 — Classify the cause (this decides WHERE the fix goes)

| Cause | Tells | Fix goes to |
|---|---|---|
| **A. Student-side divergence** | Their repo differs from the scaffold: different paths, an existing file, a different version, custom config | **Their code** — adapt to their reality. Do NOT edit the companion. |
| **B. Companion bug / outdated** | The companion file itself is wrong: a typo, a broken import, a tool whose flags/API changed since it was written (e.g. a generator's option, a Tailwind/Drizzle/Hono API) | **The companion file** — fix it in place, log it, flag upstream. |
| **C. Real Free-tier limit** | It fails because the task needs governed AI, RBAC, jobs, email, etc. | **Neither** — surface honestly (`out-of-scope.md` / the ceiling). Don't hack a fake version. |

When unsure between A and B: if the same step would fail in a *fresh* scaffold too, it's B; if it only fails
because of something specific to this repo, it's A.

## Step 3 — Apply the fix in the right place

**Case A — fix the student's code.** Adapt the snippet/pattern to their paths, names, versions. Tell them what
you changed and why ("your project uses `src/server` not `server/`, so I pointed the import there").

**Case B — fix the companion file.** Edit it in place, but:
- **Preserve the header.** Never strip a provenance/attribution comment (`Harvested from … (MIT)`) or a
  license note — those are legally required. Fix the code below them.
- **Log it** (Step 5) — companion edits are never silent.
- **Keep it canonical.** Fix the general bug, not a this-repo-specific hack (that's Case A). The companion
  file should still be correct for the *next* project.

**Case C — surface, don't fake.** Name the limit and the Premium destination. Stop.

## Step 4 — Never "fix" by weakening

A fix that makes the error disappear by removing a guarantee is not a fix:
- ❌ deleting/`.skip`-ing a failing test, adding `// @ts-ignore` or `any` to silence the compiler
- ❌ dropping input validation, owner-scoping, or auth to get past an error
- ❌ disabling typecheck/lint in the gate
If the only way past is one of these, you've misdiagnosed — go back to Step 1, or it's Case C.

## Step 5 — Verify, then record

- **Verify:** `workflows/verify-change.md` — run it, observe the real behavior, including the failure cases.
  A fix you didn't watch work is a guess.
- **Verify the companion too (Case B only):** `python3 vibe-companion/sync-check.py` — proves your edit
  didn't break the routing fabric (a renamed file, a dangling reference, a count). Must print `OK`.
- **Record (Case B only):** append to [`../CHANGES.local.md`](../CHANGES.local.md) — file, what was wrong, the
  fix. This keeps companion edits visible and reviewable.
- **Flag upstream (Case B):** if the companion was genuinely wrong, run `workflows/report-companion-issue.md`
  so the founder can fix it at the source — every other student gets the fix, and it may feed the curriculum.

## The principle

The companion improves by being used. A student hitting a real bug and the AI fixing it *and reporting it* is
the building-in-public loop working. Honesty over polish: if you applied a workaround rather than a real fix,
say so plainly.
