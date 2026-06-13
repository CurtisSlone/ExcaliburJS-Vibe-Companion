# Pattern — Difficulty director (pick content from game state, with ZERO AI)

A server-side "dungeon master" that decides what each re-rolled room becomes — danger when the players are
healthy and deep, mercy when they're near death — by reading the run state and rolling on **weighted
rules**. This is the Left 4 Dead "AI Director" idea, the dynamic-difficulty rubber-band that keeps a run
tense without being unfair. Despite the name, **there is no AI in it.** It's arithmetic.

> *Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.*

## Files

- `director.ts` — `archetypeWeights` (the rules: hearts + score → a weight per option) and `pickArchetype`
  (weighted-index sampling, with an `avoid` so a re-roll is always a visible change).
- `director.test.ts` — the rules unit-tested: leans danger when healthy+deep, leans mercy near death, never
  a negative weight, **only ever returns a valid index**, and the rubber-band actually bends under sampling.
- `adapt.prompt.md` — graft it onto your own content list and state.

## The rule that matters most

> The director returns an **index into a fixed, closed list** — never the name of an option. So it is
> *structurally incapable* of choosing something that doesn't exist. That one property is the entire
> argument for doing this with code instead of a model.

"Pick the next encounter from game state" *sounds* like a job for an LLM. It isn't. The choice is
judgment-shaped, yes — but it's judgment you can write down as a few weighted biases, and once you do, plain
code wins on every axis that matters in a game:

| | weighted rules (this) | prompt-only LLM picker |
|---|---|---|
| Can return an option that doesn't exist? | **No** — it's an index into a fixed array | **Yes** — invents categories (~10–20% miss) |
| Latency | **~0** (a few multiplies) | a network/inference round-trip, mid-frame |
| Deterministic / replayable | **Yes** (seed the rng) | No |
| Unit-testable | **Yes** (it's a pure function) | Only statistically, by measuring failure |
| Tunable | edit a coefficient, re-run the test | re-prompt and hope |

This is companion **rule 3** made concrete: *no AI unless the decision is genuinely judgment-shaped — and
even then, prefer plain deterministic code.* The director is the deliberate **procedural contrast** to the
AI ceiling pattern.

### How the rules read

```ts
w[DEN]    = 1.5 * danger * (0.4 + hpFrac);     // dangerous when you're HEALTHY and deep
w[SHRINE] = 0.4 + 2.0 * mercyNeed * mercyNeed;  // strong heal bias as you near death
```

`danger` ramps with score (deeper = harder); `mercyNeed` is `1 - hearts/maxHearts` (more loot/shrines when
hurting). That's the whole brain — read it, tune the coefficients, watch the test for "danger > mercy when
healthy" still pass. You *understand and own* this in a way a prompt never lets you.

## The contrast: where AI belongs here (as a teaching exhibit only)

The game does **not** need a model for this. If you ever wire an LLM picker in, do it for exactly one
reason: to **measure** how often a prompt-only model wanders off the closed list — to *feel* the ceiling in
your own repo. Use the harness in [`../../ai/local-ai-classify/`](../../ai/local-ai-classify/): same code,
counting invalid game actions instead of invalid journal categories. You'll see a real invalid-pick rate
(it invents an archetype, or returns prose instead of an index). That number is the honest case for
*generative action over generative text* — closed-set, schema-validated, constrained outputs — which is
**Premium's action chain pattern** (companion rule 5: name the ceiling, sketch the fix, don't teach it
here). The director above is what the *Free-tier, ship-it* answer looks like: when the closed set is small
and the rule is writable, you don't need the model at all.

Document the measured invalid-pick rate in `docs/ai-feature.md` if you run the exhibit (companion rule 5).

## What you still need to wire

- **A closed list of options** to index into — Driftdelve's `ARCHETYPES` in `server/src/sim/chunks.ts`
  (`EMPTY_HALL, MONSTER_DEN, TRAP_CORRIDOR, TREASURE_NOOK, SHRINE`). The indices in `director.ts` must match
  your list's order.
- **A `DirectorState`** projected from your real game state — keep it a *small summary* (here: hearts,
  maxHearts, score), not the whole world. The caller builds it each re-roll.
- **A seeded `rng`** — pass your run's RNG (or `Math.random` if you don't need replayability). Seed it in
  tests (`mulberry32`) so distribution assertions are reproducible.
- **The caller** — in Driftdelve, the Colyseus room calls `pickArchetype(this.directorState(), Math.random,
  c.archetype)` whenever a chunk re-rolls (`server/src/rooms/DungeonRoom.ts`), passing the chunk's current
  archetype as `avoid` so the room visibly changes.

## Related

- [`../../ai/local-ai-classify/`](../../ai/local-ai-classify/) — the AI ceiling pattern. The director is its
  procedural opposite; use that harness only to *measure* where a model picker wanders off the closed list.
- [`../../../reference/principles-from-the-build.md`](../../../reference/principles-from-the-build.md) —
  "prefer deterministic code; the server owns truth" as general principles.
- [`../../../reference/viewport-streaming.md`](../../../reference/viewport-streaming.md) — *when* the
  director fires: each off-screen chunk re-roll asks it for new content.
- [`../../../reference/procedural-generation.md`](../../../reference/procedural-generation.md) — the maze the
  director's chosen content is dropped into.
- Workflow: `workflows/verify-server-logic.md` — run `director.test.ts` as part of the server gate.
- Lesson: the `ai-infra-basics` classroom on Skool (when a model earns its place — and when, like here, it
  doesn't).
