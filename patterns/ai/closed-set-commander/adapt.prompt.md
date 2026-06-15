# Adapt-it prompt — Closed-set commander (read → pick → execute)

Run this with your assistant to add an AI-ish commander (a boss brain, an enemy general, an NPC director)
the honest Free-tier way.

---

**Prompt:**

> Add the closed-set-commander pattern from `vibe-companion-games/patterns/ai/closed-set-commander/` to my game.
> - Define a CLOSED `ACTIONS` list for the decision (the commander chooses ONE; deterministic code does the rest).
> - Put `picker.ts` with my SERVER sim. `pickAction(read, rng)` reads a SMALL summary of my state and returns
>   an action by weighted rules, SQUARED before sampling so the dominant counter is legible. No model yet.
> - Build the loop: on a coarse cadence (and triggers), project a small `Read`, call `pickAction`, issue the
>   action; deterministic per-tick code executes it; units keep their own local reflexes.
> - Unit-test `pickAction` with a seeded rng: each situation yields its expected counter as the modal pick;
>   survival overrides (outnumbered / low health); it ALWAYS returns a legal action.
> - THEN (optional, only if a model earns it) layer a measured model OVER the baseline: run `pickAction`
>   synchronously first (always legal), and async-call my Ollama gateway for JSON `{"action":"..."}` with
>   `format:"json"`, `temperature:0`, a timeout, ONE call in flight. Zod-validate against `z.enum(ACTIONS)`.
>   Valid + on-list → override the standing action; off-list / unparseable / timeout → count it INVALID and
>   keep the baseline. Track `invalid/calls` and show it (HUD + `docs/ai-feature.md`).

**What to verify after:**

- The commander visibly changes its action with the situation (a readout helps); a battered group turns defensive.
- `pickAction` tests pass and it's structurally incapable of an off-list choice.
- If you wired the model: the game never stalls on it and never emits an illegal action; the measured
  invalid-action rate is recorded honestly (that's the Premium-upgrade signal, CLAUDE.md rule 5).
