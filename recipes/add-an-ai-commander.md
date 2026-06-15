# Recipe — Add an AI commander (a governed, measured "smart" enemy/NPC)

A playbook for adding the *one* AI feature most games actually want: a brain that **reads the situation and
picks what a group does** — a boss director, an enemy general, an NPC quest-giver's mood. Built the honest
Free-tier way, so it ships fun without a model and stays legal *with* one.

> **Example used here:** an enemy commander that reads the player's formation and counters with a tactic
> (the Warlord build). Swap in your own decision and action set.
>
> **The whole spine:** *generative **action**, not generative text.* The model only ever **picks from a
> closed list**; deterministic code does movement, combat, everything. Do the steps in order — each works on
> its own, and you can stop after Step 4 (no model) and still have the feature.

## Before you start

- You have an authoritative server loop (`patterns/multiplayer/colyseus-room/`) and units that move/fight.
- Name the **decision** (what does the commander choose?) and write the **closed action set** as a fixed
  list. This is the load-bearing decision — everything below depends on it staying closed.

## Step 1 — The execution layer (deterministic, first)

Make each action *do something* before anything chooses it. For a squad that's maneuver geometry — where
each unit stands for `encircle` vs `flank` vs `hold` — as pure, tested functions; units keep their own
attack reflexes.

- **Pattern:** `patterns/game/squad-units/` (maneuver/role geometry) + `patterns/game/pathfinding/` (units
  route to their slots without snagging on terrain).
- **Verify:** force each action by hand (a debug key) and watch the group form the shape. No picker yet.

## Step 2 — The read (a *small* summary)

Project your real state into a few scalars/booleans the picker reasons over (posture, outnumbered, low
health, which flank). Keep it tiny — it's also what you'll serialize into a prompt later.

- **Verify:** log the read each decision; it reflects what you can see on screen.

## Step 3 — The procedural picker (the baseline that ships)

`pickAction(read, rng)` — weighted rules over the read, **squared before sampling** so the dominant counter
is legible. Returns an INDEX into the closed list (it cannot invent an action). **No model.**

- **Pattern:** `patterns/ai/closed-set-commander/` (`picker.ts`) — generalises
  `patterns/game/difficulty-director/`.
- **Lesson (why no model yet):** CLAUDE.md **rule 3** — no AI unless the decision is genuinely
  judgment-shaped, and even then prefer plain code. This *is* judgment-shaped, but it's judgment you can
  write down as a few biases.
- **Verify:** unit-test with a seeded rng (each posture → its counter as the modal pick; survival overrides);
  add a HUD readout; **playtest** (`workflows/playtest.md`). If watching it counter your posture is
  satisfying, the feature already works — you may be done.

## Step 4 — Wire it into the loop

Re-pick on a coarse cadence (~2.5s) and on triggers (heavy losses, the player re-postured); issue the action;
let the execution layer run it.

- **Verify:** over a fight, the commander's action tracks the player's posture and the group's health.

## Step 5 — (Optional) Swap in a measured model — the ceiling, handled honestly

Only if a model earns its place. Layer it **over** the baseline behind the *same* `pickAction` interface:
run the procedural pick first (always legal), async-call the model for JSON constrained to the closed list,
**Zod-validate**, and **override** only on a valid on-list reply. Off-list / unparseable / timeout → count it
**invalid** and keep the baseline.

- **Pattern:** `patterns/ai/local-ai-classify/` (the ceiling + the measurement harness) +
  `snippets/ai/ollama-client.ts` (the server-side gateway — the browser never holds the endpoint).
- **Lesson:** CLAUDE.md **rule 5** — the model returns a legal action *most* of the time, until it doesn't.
  **Measure** the invalid-action rate; record it in `docs/ai-feature.md`. The real fix beyond the wall
  (constrained decoding, action chains) is **Premium** — name it, don't build it here.
- **Verify:** the game never stalls on the model and never emits an illegal action (kill `ollama serve`
  mid-fight — it must keep running on the baseline). The measured invalid-rate is recorded honestly.

## When you're done

You have an AI feature your players *feel*, that you *understand and own*, that can't break the game, and
whose one real limitation you've **measured** rather than hidden. That's the whole promise — vibe engineering,
not vibe coding.

## Related

- `patterns/ai/closed-set-commander/` · `patterns/game/squad-units/` · `patterns/game/pathfinding/`
- `patterns/game/difficulty-director/` (procedural sibling) · `patterns/ai/local-ai-classify/` (the ceiling)
- `reference/principles-from-the-build.md` (#15–#18) · `reference/enemy-ai-as-geometry.md` (the commander layer)
