# Pattern — Closed-set commander: read → pick → execute (procedural baseline, then a *measured* model)

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-14. This is the marquee:
> a genuine **AI feature** (an enemy commander that reads your formation and counters with real tactics),
> built the honest Free-tier way. It ties together two patterns you already have —
> `patterns/game/difficulty-director/` (the procedural picker) and `patterns/ai/local-ai-classify/` (the
> measured ceiling) — into one shippable architecture.

A commander decides what a group does by **choosing one action from a closed set** — it never moves units
directly and never invents an action. Deterministic code does everything else (movement, pathfinding,
combat, economy). *Generative **action**, not generative text.* The model is an optional advisor layered over
a procedural baseline, and it is **measured, not trusted.**

> **Scope (read this).** This is the **Free-tier, honest-ceiling** version: ship the *procedural* picker (the
> real feature), and — if you bolt a model on — **measure** how often it leaves the closed set and **fall
> back** to the baseline that's already running. That's it. The *governed* version — constrained/grammar
> decoding so off-list tokens are impossible, validator gates, bounded retry/escalation, the **action chain**
> — is **Premium / out of scope** (`out-of-scope.md`, CLAUDE.md rules 4–5). Name it; don't build it here.
> Keeping the action set closed from day one is what makes that upgrade a swap, not a rewrite.

## The loop

On a coarse cadence (e.g. every 2.5s, or on a trigger): **read** the situation into a small summary →
**pick** one action from the closed set → **issue** it → deterministic per-tick code **executes** it. The
units keep their own local reflexes (attack when in range); the commander only sets *intent*.

## The four ideas that matter most

> **1. The action set is closed from day one.** A fixed list (`ACTIONS`). The picker returns an INDEX into
> it, so it is *structurally incapable* of choosing something that doesn't exist. This is the single decision
> that keeps the AI a **tuning problem, not a redesign** — and it's what makes the model swap (below) a
> one-function change instead of an architecture change.

> **2. The procedural baseline ships first — and is the model's fallback.** `pickAction(read, rng)` is a
> handful of **weighted rules** over a small read (difficulty-director style), **squared before sampling** so
> the dominant counter is legible ("it encircled *because* I clustered") while weaker options still appear.
> No model. This alone makes the feature fun; ship it, then decide if a model earns its place
> (CLAUDE.md rule 3).

> **3. Always-legal baseline + async model override.** The procedural pick runs **synchronously every time**
> and sets a legal action instantly. The model (when present) runs **async, one decision in flight**, and
> **overrides** the standing action only when it returns a valid, on-list choice. So the game never stalls on
> the model and never emits an illegal action — *"fall back to procedural" is structural, not a special case.*

> **4. Measure the model, don't trust it.** The model is *asked* (by prompt) for JSON constrained to the
> closed list and **Zod-validated** against it; every off-list / unparseable / timed-out reply increments an
> **invalid-action counter**. The `invalid/calls` rate is the honest Free-tier ceiling — surface it (HUD,
> `docs/ai-feature.md`). With a small, clearly-prompted set it's often low; it climbs with a larger/
> parameterised action space, weaker models, or looser prompts. The real fix beyond it (constrained decoding /
> action chains) is **Premium** — see `patterns/ai/local-ai-classify/` and CLAUDE.md rule 5.

## Files

- `picker.ts` — the pure procedural baseline (`pickAction`, closed `ACTIONS`, squared-weight sampling) + a
  **sketch** of the async model swap (Zod-validated, measured, fall-back-to-baseline).
- `adapt.prompt.md` — graft the loop + baseline + (optional) measured model.

## What you still need to wire

- **A small `Read`** projected from your real state each decision (a few scalars/booleans — *not* the world).
- **The execution layer** — deterministic per-tick code that turns the chosen action into movement/behaviour
  (for a squad, that's `patterns/game/squad-units/` maneuver geometry; the commander just picks which one).
- **The cadence** — re-pick on a coarse timer + on triggers (heavy losses, the player re-postured).
- **(Optional) the model** — the server-side gateway (`snippets/ai/ollama-client.ts`), a Zod enum schema over
  `ACTIONS`, the call counters, and the async override. Gate it on the model being reachable; throttle to one
  decision in flight.

## Verify

- **Pure tests** on `pickAction` (deterministic rng): each posture yields its expected counter as the modal
  pick; survival overrides (outnumbered → hold, low health → retreat); it **always returns a legal action**.
- **Live:** the commander visibly changes its action with the player's posture (a readout helps), and a
  battered group turns defensive. If you wire the model, watch the **invalid-action rate** — that number, in
  your own repo, is the honest case for the Premium upgrade.

## Related

- `patterns/game/difficulty-director/` — the procedural picker this generalises (index into a closed list, no AI).
- `patterns/ai/local-ai-classify/` — the *ceiling*: measure how often a prompt-only model leaves the closed set.
- `snippets/ai/ollama-client.ts` — the server-side gateway the model call goes through.
- `patterns/game/squad-units/` — the execution layer (maneuvers) the commander chooses among.
- `reference/principles-from-the-build.md` — "always-legal baseline + async override" and "measure the model."
- CLAUDE.md **rules 3 + 5** — no AI unless judgment-shaped; handle the ceiling honestly. `docs-templates/ai-feature.md`.
