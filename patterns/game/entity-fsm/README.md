# Pattern — Entity behaviour as a server-side FSM

Game behaviour starts as one `if` and rots from there. This pattern replaces the implicit
branching with a **named, server-side finite state machine** built on the tiny
[`StateMachine`](../../../snippets/game/state-machine.ts). Two worked examples in `entity-fsm.ts`:

- **An enemy** — `WANDER → CHASE → DEAD`, using the same nearest-target / steer-toward geometry
  the Driftdelve build used (see [`reference/enemy-ai-as-geometry.md`](../../../reference/enemy-ai-as-geometry.md)).
- **A run lifecycle** — `PLAYING → GAME_OVER → RESETTING → PLAYING`.

## The rule that matters most

> Entity behaviour lives on the **server** as an FSM. The client doesn't decide what an enemy
> does or whether the run is over — it's told the resulting state (a position, a `gameOver` flag)
> and renders it.

This is the same load-bearing principle as the rest of the multiplayer stack: **the server owns
game truth.** An FSM that drives a monster's position must run where that position is authoritative
— in the Colyseus room — or two clients will disagree about where the monster is.

## Before / after — why states beat the conditional

**Before (the Driftdelve hand-roll).** Enemy behaviour was an inline conditional in `stepMonsters`:

```ts
const prey = nearestWithin(here, players, MONSTER_CHASE_RADIUS);
if (prey) {
  // chase: steer toward prey
} else {
  // wander: drift on a timer
}
```

…and the run was a boolean plus a timer:

```ts
this.state.gameOver = true;
this.clock.setTimeout(() => this.resetRun(), RESET_DELAY_MS);
```

Both work — until they don't scale:

- **The conditional has nowhere to hang "on first sight."** You want a growl the instant the chase
  begins, not every tick it's chasing. With `if (prey)` there's no "the instant" — the branch runs
  every frame. You end up adding a `wasChasing` boolean to detect the edge, then another for the
  next effect. That's a state machine, badly — hand-rolled, one flag at a time.
- **The boolean can't represent "mid-reset."** `gameOver` is true or false; "we're rebuilding the
  dungeon right now" isn't a value it can hold. The `setTimeout` also runs *outside* the tick, so
  the reset can fire while the sim is mid-frame.

**After.** Each behaviour is a set of named states. The transition table reads like English, and —
the real payoff — **`onEnter`/`onExit` give you "the instant you switch" for free**:

```ts
CHASE: {
  onEnter(c) { c.playSound?.("enemy_alert"); }, // runs ONCE, when the chase begins
  onUpdate(c, dt) {
    if (c.hp <= 0) return "DEAD";
    const prey = nearestWithin(c.self, c.players, CHASE_RADIUS);
    if (!prey) return "WANDER";
    // steer toward prey
  },
},
DEAD: { onEnter(c) { c.onDeath?.(c); } }, // scoring/cleanup in one place, once
```

Run lifecycle becomes a cycle with no `setTimeout` — the tick *is* the clock, so reset happens
in-frame and "RESETTING" is a real, observable phase:

```
PLAYING --(hearts ≤ 0)--> GAME_OVER --(delay elapsed)--> RESETTING --(1 tick)--> PLAYING
```

You can now add a `VICTORY` state, a `STUNNED` state, a `FLEEING` state by adding a row — not by
threading another boolean through the tick loop.

## What you still need to wire

- **Build one FSM per entity** and store it alongside the entity (a `Map<id, StateMachine>` in the
  room). Call `fsm.update(ctx, dt)` from your single simulation tick — see the wiring sketch at the
  bottom of `entity-fsm.ts`.
- **Refresh the `Ctx` each tick before `update`** — the live player positions, the entity's current
  hp, `now`. The states are pure logic; the room feeds them the world.
- **The side-effect hooks** (`onDeath`, `playSound`, `rebuildDungeon`, `onBanner`) are yours to
  supply. Keep them out of the state logic so the states stay testable. In the room, `onDeath`
  deletes from the schema and bumps score; `onBanner` flips the synced `gameOver` flag.
- **Don't drive an authoritative FSM from the client.** If the client needs a *cosmetic* state
  machine (an idle/walk animation), that's fine client-side — but the gameplay-deciding one stays
  on the server.
- **Freeze the world while not `PLAYING`.** Gate the enemy ticks behind `if (run.is("PLAYING"))` so
  monsters don't keep moving during GAME_OVER/RESETTING.

## Related

- Snippet: [`snippets/game/state-machine.ts`](../../../snippets/game/state-machine.ts) — the engine
  the examples sit on. Read it first.
- Reference: [`reference/enemy-ai-as-geometry.md`](../../../reference/enemy-ai-as-geometry.md) — why
  the steering is plain math, not a model call (companion rule 3).
- Pattern: [`patterns/multiplayer/colyseus-room/`](../../multiplayer/colyseus-room/) — where these
  FSMs actually run, and how state reaches the client.
- The ceiling (companion rule 5): if you're tempted to ask an LLM to *pick* the enemy's next state,
  stop — that's a closed set of transitions, exactly what constrained generation is for. Measure the
  invalid-pick rate first (`patterns/ai/local-ai-classify/`); the real fix is Premium's action chain.
