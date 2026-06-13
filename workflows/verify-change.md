# Workflow — Verify a change actually works

**Run when:** after making any change the student cares about. The point: **observe the real behavior**, don't
just assert it compiles. "It should work" is not "it works."

## Steps

1. **Build it** — `build.md` (typecheck + build green). Compiling is necessary, not sufficient.
2. **Run it** — `run-local.md` (app up, DB up).
3. **Exercise the actual change:**
   - **API change:** `curl` the endpoint with real input and check the status + body — including the failure
     cases (401 without a session, 400 on bad input, 404 for someone else's row).
   - **UI change:** load the page, do the thing, confirm the screen updates. (If you can drive a browser, take
     a screenshot; otherwise tell the student the exact steps to click.)
   - **DB change:** query the row (`drizzle-kit studio` or a select) and confirm the data is shaped as
     intended.
4. **Check the logs** — no errors/warnings printed during the action.

## Pass when

The change does the thing, with your own eyes/curl — and the relevant failure cases behave correctly too, not
just the happy path.

## On failure

Report what you actually observed vs. expected ("expected 201, got 500; server log says
`null value in column user_id`"). That observation is the start of the fix — feed it into the debugging loop
(the `foundations/debugging` lesson on Skool).

## Why this is its own workflow

The school's posture is honesty over polish: state things are done only when verified. This workflow is how
the companion earns the right to say "done." It mirrors the verify checklists baked into every pattern's
`adapt.prompt.md`.
