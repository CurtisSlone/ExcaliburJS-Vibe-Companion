# Adapt-it prompt — The core loop (pure sim, Actors render)

Run this with your assistant to graft the simulation-vs-render split into your game instead of pasting it
blind. The goal isn't to copy `stepPosition` — it's to adopt the *shape*: pure sim, room composes it,
vitest tests it, Actors render it.

---

**Prompt:**

> Restructure my game's movement around the pure-simulation pattern in
> `vibe-companion/patterns/game/core-loop/`.
> - Create `server/src/sim/movement.ts` with a pure `stepPosition(pos, input, dt)` and any clamp/bounds
>   helpers. It must import NOTHING from Colyseus or my room, and must not call `Date.now()` or
>   `Math.random()`. Use *my* world's bounds and speed, not Driftdelve's `ARENA`/`PLAYER_SPEED`.
> - If any of my movement logic currently reads the clock or rolls randomness, pass those in as arguments
>   (a `now: number`, a seeded `rng: () => number`) so the function stays pure and testable.
> - Write `server/src/sim/movement.test.ts` mirroring the example: one test per rule (no input → no move;
>   held direction → moves at the right speed; diagonals normalized; clamped at the walls). Run `pnpm test`
>   and make them pass.
> - In my Colyseus room's tick (`setSimulationInterval(deltaMs => step(deltaMs/1000), 1000/60)`), call
>   `stepPosition` for each player from their buffered input and write the result back into synced schema
>   fields. The room is a thin orchestrator — it should not contain movement math.
> - On the client, make sure I send an INTENT (`room.send("input", {up,down,left,right})`) and render the
>   server's positions in `postupdate` — never move the player locally and report the position. If I'm
>   currently doing client-authoritative movement, flag it and fix it.

**What to verify after:**

- `server/src/sim/movement.ts` has no import from `@colyseus/*` or the room, and no `Date.now()`/
  `Math.random()`. If it needs either, they're parameters. (Grep for them.)
- `pnpm test` passes and the tests call `stepPosition` directly — not through a room or a mock.
- Two browser windows: holding right in one moves that player in BOTH within a beat (the server is the
  source of truth, both clients mirror it).
- The client sends `{up,down,left,right}`, never an `{x,y}` position. (Watch the network frames, or grep
  your `room.send` calls.) If the client can send a position, the server is trusting the client — that's
  the bug this pattern exists to prevent.
- Then drive the *composed* room headlessly: `workflows/verify-server-logic.md` (held right 0.5s →
  server x increased by ~speed·dt).
