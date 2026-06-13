# Adapt-it prompt — Tiny state machine

Run this with your assistant to graft `state-machine.ts` into your game cleanly instead of
pasting it blind.

---

**Prompt:**

> Add the tiny state machine from `vibe-companion/snippets/game/state-machine.ts` to my project.
> - Put it where my shared sim/utility code lives (on the **server** if behaviour is
>   authoritative — enemy AI, run lifecycle — since the server owns game truth). Check first.
> - It's generic over `S extends string` (the state names) and `Ctx` (whatever the states need
>   to read and mutate — the entity, the room, a scratch object). Don't widen either to `any`.
> - Pick ONE piece of behaviour I currently express as nested `if/else` and rewrite it as states.
>   Name each state, and move each branch's side effects into `onEnter`/`onExit` where they belong.
> - Call `update(ctx, dt)` from my existing tick (the Colyseus `setSimulationInterval`, or an
>   Excalibur `onPreUpdate`) — don't introduce a second loop.

**What to verify after:**

- **There is exactly one current state at all times** — log `fsm.current` for a tick and confirm
  it reads like English ("WANDER", "CHASE"), not a tangle of booleans.
- **`transition()` is the only place state changes** — search for any code that reassigns
  `fsm.current` directly; there should be none.
- **`onEnter`/`onExit` fire on the switch** — put a `console.log` in each and watch them pair up
  exactly once per transition.
- It still ticks from your **one** game loop, and (if authoritative) it lives **server-side**.

**Where this goes next:**

- For worked, server-side examples (an enemy `WANDER → CHASE → DEAD`, a run lifecycle), see
  `vibe-companion/patterns/game/entity-fsm/`.
