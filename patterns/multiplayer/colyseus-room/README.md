# Pattern — Authoritative Colyseus room

> Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.

The server-side spine of a multiplayer game: one room class that **owns all game truth**. Clients send
intents ("I'm holding right"); the server validates them, simulates the world on a fixed tick, and the
synced state class broadcasts the results. Clients render what they're told and nothing more.

This is the load-bearing shape for every realtime feature you'll add. Get it right once and movement,
scoring, collisions, spawning, and the win/lose condition all live in the same trustworthy place.

## Files

- `game-room.ts` — the pattern: a `@colyseus/schema` state class + `onMessage("intent")` + a
  `setSimulationInterval` tick + `onJoin`/`onLeave`. Trimmed to the essentials (movement, a shared counter,
  bump damage) so the shape is visible.
- `adapt.prompt.md` — the prompt to graft it in for your game's entities and rules.

## The four parts

1. **A `@colyseus/schema` state class** (`GameState`). `@type`-annotated fields and `MapSchema`s of
   sub-schemas. This object IS the network protocol — mutate it and Colyseus diffs and broadcasts the
   change automatically. If a value isn't on the schema, the client never sees it (that's where you keep
   server-only tuning knobs and bookkeeping).
2. **`onMessage("intent", …)` that trusts nothing.** It coerces the payload to booleans (`raw?.up === true`)
   and stashes it. It NEVER reads a position, a score, or an outcome from the client. The client says what
   it's *trying* to do; the server decides what *happens*.
3. **`setSimulationInterval(fn, 1000/60)` — the fixed tick.** The one place positions, collisions, score,
   and the win/lose flag are computed. You mutate `this.state` here; the schema handles the wire.
4. **`onJoin` / `onLeave`.** Add/remove the player's schema entry, and clean up the server-only `Map`s
   (inputs, timers) or they leak across a long-lived room.

## The rule that matters most

> **Clients send intents; the server computes every position, score, and outcome in the tick.** The client
> never sends "I am at (x, y)" or "I scored" — only "these keys are down." If you ever find yourself reading
> a coordinate or a score out of a client message, stop: that's the door every cheat walks through, and it's
> the bug AI-generated multiplayer code makes most.

Take only one thing from this pattern, take that. It's the difference between "a game with multiplayer" and
"a shared text field anyone can overwrite."

### Intents can carry modifiers — the effect still belongs to the server

An intent isn't only direction keys. It can carry a small flag — `{...keys, attacking: true}`,
`{...keys, sprinting: true}` — that *changes how the tick interprets the input*. Warlord uses this so the
player **moves at a damped speed while swinging**: the client owns the swing *animation window* (a timer +
locked facing), but it can't make itself move slower — it only sends intents. The flag rides along and the
server's `step()` scales the speed (`PLAYER_SPEED * (input.attacking ? 0.3 : 1)`). The split to keep:
**presentation (the animation) on the client; the effect (speed, rooting, i-frames) on the server.** Same
rule as above — coerce the flag (`raw?.attacking === true`), never trust a client-sent *result*.

## The gotcha — schema 3 decorators need a tsconfig flag

`@colyseus/schema` ^3 marks synced fields with **legacy** decorators. For them to work your `tsconfig.json`
needs:

```jsonc
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "useDefineForClassFields": false  // ← the non-obvious one
  }
}
```

With `useDefineForClassFields` at its TS default (`true`), each class-field initializer (`x = 0`) redefines
the field as an own-property and **shadows the accessor the `@type` decorator installed on the prototype** —
so the field works locally but **never syncs**, with no error. Symptom: your room runs, the player moves on
the server, but the client sees frozen state. If you'd rather not touch tsconfig, declare types the
decorator-free way instead:

```ts
import { Schema, MapSchema, defineTypes } from "@colyseus/schema";

class Player extends Schema { x = 0; y = 0; invuln = false; }
defineTypes(Player, { x: "number", y: "number", invuln: "boolean" });
```

`defineTypes` is immune to the field-initializer issue and is the safer default if your toolchain fights
decorators.

## What you still need to wire

- **Your entities.** `Entity` here is a stand-in. Make a `@type` sub-schema per kind of thing the client
  must render (enemies, pickups, projectiles), each at minimum `{ x, y }`. Add fields only when the client
  truly needs them on screen (rule 11 — "no field exists without a reason"; every synced field costs
  bandwidth).
- **Your simulation.** Keep the heavy math (movement, collision) in pure functions in a `sim/` folder and
  call them from `step()` — that's what makes them unit-testable without a running room
  (see `workflows/verify-server-logic.md`).
- **Registration.** `gameServer.define("game", GameRoom)` in your server entry — see
  `snippets/game/server-bootstrap.ts`.
- **A client.** Something to join the room and render its state — `patterns/multiplayer/client-integration/`.

## Related

- `snippets/game/server-bootstrap.ts` — stands this room up on a one-port Hono + Colyseus server.
- `patterns/multiplayer/client-integration/` — the other half: joining the room and rendering `room.state`.
- `snippets/game/state-render-mirror.ts` — `syncEntities`, the client helper that mirrors this room's
  `MapSchema`s onto Excalibur Actors.
- `patterns/game/core-loop/` — the fixed-tick simulation loop this room's `setSimulationInterval` drives.
- `workflows/verify-server-logic.md` — unit-test the sim functions `step()` calls, with no room running.
