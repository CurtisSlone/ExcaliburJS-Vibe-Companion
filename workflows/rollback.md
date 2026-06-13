# Workflow — Roll back (stop the spiral)

**Run when:** fixes are making it worse — every fix breaks something new, edits are spreading into unrelated
files, or the same bug keeps coming back. That's the **spiral** (the `foundations/debugging` lesson on Skool).
The fastest way forward is often backward.

## Step 1 — Recognize it early

Two of these together = stop fixing, start reverting:
- each fix cascades into the next
- the blast radius is bigger than the bug (a label change is editing the schema)
- the bug returns in a new costume each session

## Step 2 — Get back to a known-good state

```bash
git status                       # what's changed
git stash                        # park current changes (recoverable) — or:
git restore <file>               # discard changes to one file
git restore .                    # discard ALL uncommitted changes (back to last commit)
git reset --hard <commit>        # nuke back to a specific known-good commit (uncommitted work is lost)
git checkout -b retry <commit>   # branch from a good point and retry cleanly
```

Prefer the gentlest that works: `restore <file>` over `restore .` over `reset --hard`. If there's no good
commit to return to, that's a lesson — commit working states more often (`workflows/pre-commit.md`).

## Step 3 — Reassess before re-trying

Back at green, ask the question from debugging lesson 3 — **throw it out or rework it?**
- If the approach was wrong, don't re-apply the same fix harder. Change the approach.
- Re-diagnose from the real error (`workflows/self-correct.md` Step 1), this time with a clean tree.
- Make ONE change, verify it (`workflows/verify-change.md`), commit, repeat. Small steps you can roll back beat
  big leaps you can't.

## Step 4 — If a companion file was the culprit

If the spiral started because a companion snippet/pattern was wrong (Case B in `self-correct.md`), fix the
companion file once at the source rather than patching its output repeatedly downstream — then
`workflows/report-companion-issue.md`.

## Related

- Lessons: `module-01-debugging/` (the spiral, throw-out vs rework), `module-03-git/lesson-4` (recovery).
