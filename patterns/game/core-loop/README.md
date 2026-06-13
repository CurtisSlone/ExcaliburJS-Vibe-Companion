# Pattern — The core loop: pure simulation, Actors render the result

> Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.

The single most important structural decision in a server-authoritative game: **your game logic is a pure
function of `(state, input, dt)`, and everything else just calls it or draws its output.**

- The **room** (Colyseus) owns the state and calls the pure sim once per tick.
- **vitest** calls the exact same pure functions with hand-made inputs and asserts on the result.
- **Excalibur Actors** never decide anything — they read the synced positions and move sprites to match.

That split is what makes a real-time multiplayer game *testable*. You can't unit-test "did the player move
right" if "move right" is tangled up with a Colyseus room, a socket, and a render frame. Pull the math out
into a function with no I/O and the test writes itself.

## Files

- `movement.ts` — the pure sim, lifted from Driftdelve's `server/src/sim/movement.ts`. `stepPosition`
  (advance a position by one tick of held input) and `clampToArena` (keep it inside the walls). No Colyseus,
  no imports from the room, no `Date.now()` — just math.
- `movement.test.ts` — the vitest that proves it. Notice every test is three lines: build an input, call the
  function, assert. That's the payoff.
- `adapt.prompt.md` — the prompt to graft this split into your game.

## The rule that matters most

> The simulation is a **pure function of `(state, input, dt)`**: same inputs in → same state out, no I/O,
> no randomness it doesn't receive as an argument, no reading the clock. The room calls it each tick;
> vitest calls it with fake inputs; Actors render whatever it produced.

If a function needs `Date.now()`, `Math.random()`, or `this.state`, it is **not** part of the pure sim —
pass those in as arguments (a `now` number, a seeded RNG, a plain `{x, y}`) so the test can control them.
Driftdelve's monster and director sims do exactly this: `pickArchetype(state, rng)` takes its randomness as
a parameter so the test can feed it a fixed sequence.

### How the room composes it (the real tick)

The Colyseus room's `step(dt)` is a thin orchestrator. It reads the buffered input, calls the pure sim, and
writes the result back into synced state — the schema fields the client mirrors:

```ts
// in the room, once per tick (setSimulationInterval(... , 1000/60)):
private step(dt: number) {
  this.state.players.forEach((player, sessionId) => {
    const input = this.inputs.get(sessionId) ?? NO_INPUT; // buffered from "input" messages
    const desired = stepPosition({ x: player.x, y: player.y }, input, dt); // ← pure call
    const moved = slideMove(here, desired, solids);        // ← pure call (see aabb-collision)
    player.x = moved.x; // write back into synced state → clients render it
    player.y = moved.y;
  });
}
```

The client never runs `stepPosition`. It reads keys, sends an *intent*, and waits for the server's answer:

```ts
// in the browser, once per frame:
game.on("preupdate", () => {
  const input = readInput();                 // {up,down,left,right} from the keyboard
  if (changed) room.send("input", input);    // send the INTENT, not a position
});
game.on("postupdate", () => {
  s.players.forEach((p, id) => actor.pos.setTo(p.x, p.y)); // render the server's truth
});
```

That's the whole loop: **client sends intent → server simulates with the pure sim → server broadcasts state
→ client renders.** The client proposes; the server disposes.

## What you still need to wire

- **A Colyseus room** that owns the state and calls your sim each tick — see
  `../../multiplayer/colyseus-room/`. The `setSimulationInterval(deltaMs => step(deltaMs/1000), 1000/60)`
  call is what drives `step`.
- **Collision**, if your world has walls or solids — the room composes `slideMove` right after
  `stepPosition`. See `../../../snippets/game/aabb-collision.ts`.
- **The client mirror** — read keys, send intents, render synced state. See
  `../../../snippets/game/state-render-mirror.ts` and `../../multiplayer/client-integration/`.
- **An arena size.** Driftdelve's `ARENA`/`PLAYER_SPEED`/`PLAYER_HALF` are tuning constants; the trimmed
  `movement.ts` here inlines a placeholder `ARENA` so the file stands alone — replace it with your world's
  bounds.

## Why this, not client-side movement

The naive version moves the player on the client and tells the server where it ended up. That's the bug that
ends every multiplayer game: the client can claim *any* position (teleport, walk through walls, dodge every
hazard) and the server believes it. Here the client only ever says "I'm holding right"; the server decides
what that *means*. Cheating becomes "lie about your keypresses," which buys nothing.

## Related

- `../../multiplayer/colyseus-room/` — the authoritative room that calls this sim each tick.
- `../../../snippets/game/aabb-collision.ts` — the collision the room composes right after movement.
- `../entity-fsm/` — the same purity rule applied to enemy/NPC state machines.
- `../difficulty-director/` — a pure `pick(state, rng)` decision the room calls (and the AI-ceiling story).
- `../../../workflows/verify-server-logic.md` — drive the *composed* room and assert on synced state.
- `../../../workflows/test.md` — run the vitest suite; `../../../workflows/playtest.md` — the feel gate.
