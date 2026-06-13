# Adapt-it prompt — Entity behaviour as a server-side FSM

---

**Prompt:**

> Using `vibe-companion/patterns/game/entity-fsm/entity-fsm.ts` as the template, convert one piece
> of my game's behaviour from inline conditionals into a state machine, **on the server**.
> - Pick the behaviour: an enemy's chase/wander, my run/round lifecycle, a hazard's arm/fire cycle.
>   Tell me which `if/else` you're replacing before you write code.
> - Name the states (UPPER_SNAKE), define the `Ctx` as exactly what those states read and mutate
>   (my real Colyseus schema instance + a view of the world), and reuse my existing steering/geometry
>   helpers — don't reimplement `nearestWithin`/`towards` if I already have them.
> - Move per-transition side effects into `onEnter`/`onExit` (the "growl on first sight", the score
>   award on death, the banner flip on game-over). Keep them as hooks the room supplies, so the
>   states stay pure.
> - Build one FSM per entity, store it next to the entity, and call `fsm.update(ctx, dt)` from my
>   **existing** simulation tick — don't add a second loop or a `setTimeout`.
> - Gate the rest of the sim behind the lifecycle state (freeze enemies when not PLAYING).

**What you must NOT do:**

- Don't move behaviour to the client. The FSM that decides positions/outcomes stays server-side
  (the server owns game truth). A cosmetic animation FSM on the client is fine and separate.
- Don't ask an LLM to pick the next state. State transitions are a closed set — plain code.

**What to verify after:**

- **Log `fsm.current` for a few seconds** — it reads like English and matches what you see on screen.
- **`onEnter` fires exactly once per entry** — put a log in CHASE.onEnter; it shouldn't spam each tick.
- **The run cycle completes in-frame** — kill yourself, watch GAME_OVER → RESETTING → PLAYING with no
  stray `setTimeout`; the dungeon rebuilds and you respawn.
- **Two clients agree** — open two browsers; the monster is in the same place and the run resets for
  both, because only the server ran the FSM.
- Then run `vibe-companion/workflows/playtest.md` (60 seconds of feel) and, if it exists,
  `workflows/verify-server-logic.md`.
