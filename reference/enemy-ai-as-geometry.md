# Enemy "AI" is geometry — and a speed just slower than yours

> Idiom-reading reference, not a paste-this snippet. The technique, when to reach for it, the pitfall —
> and where the build actually uses it.
>
> *Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.*

## The one idea

Most enemy "AI" in a 2D action game is not AI. It's a couple of vector operations and a speed number tuned
to be **just slower than the player's**. Chase, flee, patrol, "notice you, then come get you" — all of it
is: *how far is the nearest target, and which way is it?* That's a distance check and a unit vector. No
pathfinding, no state-machine-of-the-mind, and emphatically no model call (companion rule 3: hard-coded
behaviour beats a model for anything deterministic, and steering is deterministic).

What makes an enemy feel smart is almost never the cleverness of the decision. It's the **tuning** of three
plain numbers — detection radius, chase speed, and recovery frames — which is exactly the stuff a model
call would make worse: slower, non-deterministic, and impossible to unit-test.

## The technique: two pure functions

Everything the monster decides reduces to two pure, testable helpers — no engine, no RNG, no I/O:

```ts
// The nearest target within `radius`, or null if none is in range. (Compare squared distance
// so there's no sqrt in the hot loop.) This is the whole "does it see a player?" decision.
export function nearestWithin(from: Pt, points: Pt[], radius: number): Pt | null {
  let best: Pt | null = null;
  let bestSq = radius * radius;
  for (const p of points) {
    const dx = p.x - from.x, dy = p.y - from.y;
    const sq = dx * dx + dy * dy;
    if (sq <= bestSq) { bestSq = sq; best = p; }
  }
  return best;
}

// Unit vector pointing from `from` toward `to` (zero vector if they coincide).
export function towards(from: Pt, to: Pt): Pt {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  return len === 0 ? { x: 0, y: 0 } : { x: dx / len, y: dy / len };
}
```

The room glues them into the classic **wander-vs-chase**: each tick, ask `nearestWithin(monster, players,
CHASE_RADIUS)`. Got a target? steer `towards` it at chase speed. Got `null`? drift at wander speed. That's
the entire brain.

```ts
const target = nearestWithin(monster, players, MONSTER_CHASE_RADIUS);
if (target) {
  const dir = towards(monster, target);
  monster.vx = dir.x * MONSTER_CHASE_SPEED;   // chase
  monster.vy = dir.y * MONSTER_CHASE_SPEED;
} else {
  // drift: random heading at MONSTER_WANDER_SPEED (the room owns this randomness)
}
```

`towards` also gives you **flee** for free — negate it. And **patrol** is `towards` a waypoint instead of a
player. One unit-vector function, three behaviours.

## The part that's actually the game: tuning

The decision is trivial; the *feel* lives in three constants. From Driftdelve:

```ts
export const MONSTER_CHASE_RADIUS = 120; // px — closer than this and it gives chase
export const MONSTER_WANDER_SPEED = 45;  // px/s drifting aimlessly
export const MONSTER_CHASE_SPEED  = 110; // px/s hunting — DELIBERATELY < player's 160
```

- **Chase speed < player speed** is the load-bearing one. A monster that catches you with pure pursuit
  isn't a threat, it's a death sentence — the run becomes unfair. Keep it slower so a chase is *tense but
  escapable*; the player outruns it by committing to a direction. (Want it scary anyway? Make it faster but
  give it a short re-acquire delay, or have it lose you outside the radius — don't just crank the speed.)
- **Detection radius** decides how alert the dungeon feels. Small = you sneak; large = the room reacts as
  you enter. It's a dial for tension per room, not a correctness knob.
- **Post-hit invincibility frames (i-frames).** When a monster (or hazard) lands a bump, give the player a
  brief window of no-damage. Without it, overlap = damage every tick = you lose three hearts in one frame
  standing still. I-frames are what turn "instant unfair death" into "a hit, then a beat to react." This is
  fairness, not polish.

These are numbers you tune by **playing** (`workflows/playtest.md`), not by reasoning. Because the helpers
are pure, you can also unit-test the *logic* (does it pick the nearest in range? does it return null when
the radius is empty? is the steer a unit vector?) and tune the *numbers* by feel — the right division of
labour.

## When to reach for this

- **Reach for geometry** for any arena/room-based enemy: top-down crawlers, twin-stick, bump-combat,
  hazards that home in. If the enemy and target are in the same open space, distance + direction is the
  whole solution. Most arena games never need anything more.
- **Don't reach for a state machine** until the behaviour has genuinely distinct *modes* with transitions
  (idle → alert → chase → search-last-seen → return). When it does, see
  [`patterns/game/entity-fsm/`](../patterns/game/entity-fsm/) — but keep `nearestWithin`/`towards` as the
  sensing layer *inside* each state. FSM for the modes, geometry for the steering.

## When it earns an FSM — moods over geometry (Warlord)

Warlord's foe wanted to feel like a *predator*, not a heat-seeking missile, so it graduated to a small FSM —
still pure geometry inside each state, still no model. Two more steering primitives join `towards`:

```ts
// step AWAY from a threat (retreat / kite). It's just `towards` negated.
export function fleeStep(pos: Pt, threat: Pt, speed: number, dt: number): Pt {
  const dx = pos.x - threat.x, dy = pos.y - threat.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: pos.x + (dx / d) * speed * dt, y: pos.y + (dy / d) * speed * dt };
}

// CIRCLE a target at radius `standoff` (the "stalk"): move tangentially, with a gentle radial pull so it
// holds the ring instead of drifting. `dir` is ±1 (which way round).
export function orbitStep(pos: Pt, center: Pt, standoff: number, dir: number, speed: number, dt: number): Pt {
  const rx = center.x - pos.x, ry = center.y - pos.y;
  const d = Math.hypot(rx, ry) || 1;
  const ux = rx / d, uy = ry / d;                      // toward the center
  const tx = -uy * dir, ty = ux * dir;                 // tangent (perpendicular)
  const err = Math.max(-1, Math.min(1, (d - standoff) / standoff));
  let vx = tx + ux * err * 0.85, vy = ty + uy * err * 0.85;   // blend in a radial correction
  const m = Math.hypot(vx, vy) || 1;
  return { x: pos.x + (vx / m) * speed * dt, y: pos.y + (vy / m) * speed * dt };
}
```

**The states** are a plain switch: `roam` (wander when unaware) → `stalk` (orbit you at a standoff) →
`lunge` (a timed dart-in) → `attack` (fire the [melee phase machine](../patterns/game/melee-combat/)) →
`retreat` (back off after a lunge or a hit). Each state is one of the steering primitives at a
state-specific speed. Geometry does the moving; the FSM picks which.

**The part that makes it a *character* is a MOOD layer over the FSM** — a derived value that re-tunes the
standoff + lunge cadence without adding states:

```ts
const mood =
  enemy.hp <= LOW_HP        ? "desperate"   // hurt badly → keep your distance, stop lunging (self-preservation)
  : now < enragedUntil || bold ? "aggressive" // provoked by a hit (or a bold temperament) → press in, lunge often
  : "cautious";                              // default → mostly circle, the occasional probing lunge
```

Three transient signals drive it, and they're the whole personality: **provoke-on-hit** (a strike sets
`enragedUntil = now + 4s` → it turns aggressive and comes back at you), **desperate-at-low-hp** (it turns
wary and kites when nearly dead), and a per-enemy **temperament** (~1 in 3 spawns `bold`, aggressive from the
start — so a room has variety). Same geometry, same FSM; a couple of booleans turn "it chases" into "it
sizes you up, gets angry when you hit it, and runs when you nearly kill it." All still deterministic,
unit-testable, and tuned by feel — never a model call.

> The lesson: reach for the FSM when there are real modes (Warlord had them: roam/stalk/lunge/attack/retreat),
> and add a **mood** — a derived re-tuning, not new states — when you want the behaviour to *read* as a
> character. Geometry for steering, FSM for modes, a mood for personality.

## The pitfall — and when you'd actually graduate to pathfinding

The pitfall is **reaching past geometry too early**. Two flavours:

1. **A model call for steering.** Never. It's slower, non-deterministic, can't be unit-tested, and a stray
   output sends the monster through a wall. Steering is the textbook case of "don't use AI" (rule 3).
2. **Pathfinding before you need it.** Real graph pathfinding (A*, Dijkstra) earns its keep in exactly one
   situation: there are **walls between the monster and the target** and it must *route around* them. Naive
   `towards` walks the monster straight into a wall and it sticks there, looking dumb. *That's* the signal.

   Until then — open rooms, short sightlines, doorways the player and monster share — `towards` plus simple
   collision sliding is enough and far cheaper. When you do graduate, the algorithm reference has it:
   model the walkable tiles as a graph and run `graph/dijkstra` (cf. the official `sample-pathfinding`) —
   see `reference/typescript-examples/SUGGESTIONS.md`. But reach for it because the monster is visibly
   stuck on walls, not because pathfinding sounds more "real." Most arena games never cross that line.

## Where the build uses it

- `server/src/sim/monster.ts` — `nearestWithin` and `towards`, plus the three tuning constants. Pure on
  purpose: the room owns the wander randomness and the integration; these are the deterministic decisions.
- The wander-vs-chase glue and i-frame handling live in the Colyseus room
  (`server/src/rooms/DungeonRoom.ts`), which calls these helpers each simulation tick.
- The **mood-FSM** instance is Warlord's `server/src/sim/combat.ts` (`chaseStep`/`fleeStep`/`orbitStep`) +
  the `roam/stalk/lunge/attack/retreat` switch and the cautious/aggressive/desperate mood in its room.

## The commander layer — geometry under one order (Warlord)

Steering and a mood-FSM make one enemy a character. The next altitude makes a *group* one: a **squad** under
a single **order**, where the order only decides **where each member stands** and the member keeps the same
per-tick reflexes (chase / attack-in-range) it always had. The order is one of a **closed set of maneuvers**
(`charge`, `v_formation`, `pincer`, `flank_*`, `turtle`, `feint`, `retreat`), and each maneuver is *still
geometry* — a pure function of a **basis built from the situation**: `forward = unit(target − squadCentroid)`,
`right = ⟂forward`, then per-member offsets in that basis (a V trails the leader; a pincer splits to ±`right`;
turtle rings the centroid). Same trick as one enemy's `chaseStep`, lifted to a formation. The picker that
*chooses* the maneuver is **read → weighted rules → index into a closed list** — deterministic, no model (and
the exact spot a model later plugs into, measured: `patterns/ai/closed-set-commander/`).

And the unit can **disobey**: layer a deterministic **morale** value over each soldier (a function of squad
losses + its own wounds + the odds). When it breaks, the soldier **surrenders** and stops executing the
order — the agency lives in the unit, *separate* from the commander that issued the maneuver. Routs (a squad
fracturing under pressure, some fighting on while others yield) fall out for free, with zero AI in the soldier.

→ `patterns/game/squad-units/` (the maneuver geometry) · `patterns/ai/closed-set-commander/`
(read→pick→execute) · principle #18 (the commander/unit separation).

## A second altitude — the strategic commander (economy of force)

The maneuver picker is *tactical* (what does this engaged squad do?). Above it sits a **strategic** layer:
how much force to commit, of what kind, and when — a coarse-cadence director that reads your threat and
fields a *structured* force rather than a swarm. The lessons that made it feel like a thinking general:
**hold a reserve** (never commit everything), **scale off one factor** (a single `threat` number drives every
force level, so it grows with you and with extra players for free), and **size↔mobility as a real tradeoff**
— small fast platoons that chase, slow companies that hold ground, a battalion that crawls from a home base.
The commander even reads a unit's *echelon* as temperament when it picks a maneuver (a platoon harasses, a
company grinds). That whole strategic layer is its own pattern: `patterns/game/echelon-spawning/`.

## Prisoners with agency — surrender is a window, not a freeze

The morale/surrender agency (#18) gets richer if a surrendered unit isn't *frozen loot*. Give it a clock: a
prisoner **drifts toward another friendly band to rejoin** (re-arming), and if you don't **recruit** it within
a few seconds it **picks its courage back up and rejoins the fight**. Now surrender is a *closing window* — grab
them fast or they slip away — and you must guard a small **rally-immunity** so a just-re-armed unit doesn't
flicker surrender↔fight every tick. Same shape as the rest: deterministic agency in the unit, the timer a
plain server clock, no AI in the soldier.

## Related

- [`patterns/game/echelon-spawning/`](../patterns/game/echelon-spawning/) — the strategic altitude above:
  size↔mobility echelons and one factor that drives the whole force.
- [`patterns/game/entity-fsm/`](../patterns/game/entity-fsm/) — when behaviour needs real modes; geometry
  becomes the sensing layer inside each state.
- [`patterns/game/pathfinding/`](../patterns/game/pathfinding/) — the graduation when chase-by-geometry snags
  on terrain: a clear-line-or-route drop-in for `chaseStep`.
- [`patterns/game/melee-combat/`](../patterns/game/melee-combat/) — the attack the AI *fires* when it reaches
  range (the `attack` state), and which the player interrupts during its windup.
- [`reference/principles-from-the-build.md`](principles-from-the-build.md) — "prefer deterministic code"
  and "the server owns truth" (enemy positions are server-side; clients render them).
- Algorithm reference: `reference/typescript-examples/SUGGESTIONS.md` → `graph/dijkstra` for the
  graduate-to-pathfinding case.
- Workflow: `workflows/playtest.md` — how you actually tune the three numbers (feel beats green checks).
