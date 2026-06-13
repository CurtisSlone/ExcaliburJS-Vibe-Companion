# Workflow — Report a companion issue (feed it upstream)

**Run when:** `self-correct.md` found that a **companion file itself** was wrong/outdated (Case B) — not the
student's divergence. The local fix unblocks this student; reporting it fixes it for everyone and may feed the
curriculum. This is the building-in-public loop.

## Step 1 — Record it locally (always)

Append to [`../CHANGES.local.md`](../CHANGES.local.md):

```markdown
## <date> — <companion file path>
- **Symptom:** what failed (the real error, one line).
- **Cause:** why the companion file was wrong (typo / outdated flag / changed API / version).
- **Fix:** what you changed in the file.
- **Reported upstream:** yes/no (+ link if an issue/PR was opened).
```

This keeps every companion edit visible — the student (and the founder) can see what diverged from upstream.

## Step 2 — Draft the upstream report

The companion is a public repo (and a Skool download). Draft a tight issue or PR the student can submit:

**Issue (if you only know the symptom):**
> **File:** `vibe-companion/<path>`
> **Problem:** `<one-line symptom>` — fails on `<stack versions>`.
> **Repro:** `<the command/steps>` → `<the error>`.
> **Likely cause:** `<e.g. create-vite renamed the --template flag>`.

**PR (if you have the fix):** the one-file diff from the local fix, with the same description. Small,
single-purpose, provenance header intact.

Then tell the student where to send it (the repo's Issues/PRs, or the feedback thread in the
[Skool group](https://www.skool.com/vibe-engineering-9169)) — and that doing
so helps the whole school. Don't auto-submit on their behalf; hand them the draft.

## Step 3 — Note if it's a curriculum signal

Some companion bugs are really *lesson* gaps — a step that's confusing, a tool that changed since a lesson was
written. If so, note in the report: "this may also affect the related Skool lesson." That's how usage improves the
course, not just the code.

## Why this matters

A companion that's used but never corrected rots. This workflow is how real-world failure flows back to the
source — the school's "honesty over polish, building in public" posture, operationalized.
