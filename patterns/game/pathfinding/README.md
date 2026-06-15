# Pattern — Grid pathfinding (A*), as a drop-in for straight-line chasing

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-14. This is the
> "graduate to pathfinding" moment that `reference/enemy-ai-as-geometry.md` foreshadows: steering is enough
> until units start **getting stuck on terrain**.

Units that chase a goal in a straight line (`chaseStep`) jam against walls and water when the goal is behind
terrain. The fix is A* over your tile grid — but you don't want to A* every unit every tick. The trick is to
keep the cheap straight line for the common case and only pay for a path when the line is blocked.

## The two ideas that matter most

> **1. A* is a pure function over a walkability callback.** `findPath(isSolid, sx, sy, gx, gy)` knows nothing
> about your engine, entities, or tile encoding — it asks `isSolid(cx, cy)` and returns tile waypoints (or
> `[]` if there's no route). That keeps it unit-testable with an ASCII map and reusable for allies, enemies,
> anything. It's 8-connected with **no diagonal corner-cutting** (a diagonal step is only allowed when both
> orthogonal neighbours are open), and if the goal tile is solid it routes to the nearest open tile.

> **2. "Clear line, or route" — don't A* when you don't have to.** Wrap A* in a `chaseStepPathed` that is a
> drop-in for `chaseStep`: if the goal is close *or* there's a clear line of sight (sample the segment, no
> solid tiles), go **straight**. Otherwise follow a **cached** path of waypoints, recomputed only when it's
> stale (~500ms), the goal moved tiles, or it's consumed. Most frames take the cheap path; A* fires only when
> a unit is genuinely walled off from its target. This is what makes per-unit pathing affordable at 60 fps.

## Files

- `pathfind.ts` — pure, tested: `findPath(isSolid, sx, sy, gx, gy, maxExpansions?)` with a binary-heap open
  set, octile heuristic, corner-cut prevention, and nearest-open-tile fallback. Returns tile-coord waypoints.
- `adapt.prompt.md` — graft it in + add the `chaseStepPathed` wrapper at your approach call sites.

## The wrapper you add (sketch — lives in your room/sim)

```ts
// drop-in for chaseStep(unit, goal, speed, dt) at LONG-RANGE approaches (follow, chase, charge)
chaseStepPathed(unit, goal, speed, dt, key, grid, now) {
  const dist = hypot(goal - unit)
  if (dist < TILE * 1.2 || clearLine(grid, unit, goal)) { paths.delete(key); return chaseStep(unit, goal, ...) }
  let ps = paths.get(key)
  if (!ps || ps.goalTile !== tileOf(goal) || now >= ps.recalcAt || ps.idx >= ps.pts.length) {
    const tiles = findPath((cx,cy) => isSolidTile(grid, cx, cy), tileOf(unit), tileOf(goal))
    ps = { pts: tiles.map(toWorldCentre), idx: 0, goalTile: tileOf(goal), recalcAt: now + 500 }
    paths.set(key, ps)
  }
  if (!ps.pts.length) return chaseStep(unit, goal, ...)   // no route → best-effort straight
  while (ps.idx < ps.pts.length-1 && near(unit, ps.pts[ps.idx])) ps.idx++   // skip reached waypoints
  return chaseStep(unit, ps.idx >= ps.pts.length-1 ? goal : ps.pts[ps.idx], speed, dt)  // last hop → real goal
}
```

`clearLine` samples the segment at ~half-tile steps and checks `isSolidTile`. `key` is the unit id (so each
unit caches its own route); delete it from the `paths` map when the unit dies.

## What you still need to wire

- **A tile-walkability check** — reuse your tile-collision predicate (`solidTile(terrain, cols, rows, cx, cy)`,
  out-of-bounds = solid). See `snippets/game/tilemap-collision.ts`.
- **A `paths` map** (unit id → cached route) and the `chaseStepPathed` wrapper above; call it where you
  currently call `chaseStep` for *approach* steps (follow-into-formation, chase-an-enemy, charge). Leave
  short reflexes (orbit, flee, wander, lunge) as straight steps — they don't need it.
- **A node budget** (`maxExpansions`) sized to your map (16k comfortably covers a 200×150 overworld). A path
  that exceeds it bails to `[]` → the wrapper falls back to a straight line; log if you rely on long routes.

## Verify (unit tests + scripted client)

- Pure tests on `findPath`: straight line on open ground, **routes around a wall**, returns `[]` when walled
  off, single tile when start==goal, routes to nearest-open when the goal is solid, **no diagonal corner-cut**.
- Live: walk a unit's goal behind terrain — it should arc around instead of grinding into the wall. Your gang
  shouldn't get **abandoned** when you round an obstacle (the bug that motivated this).

## Related

- `reference/enemy-ai-as-geometry.md` — "When you'd actually graduate to pathfinding" (this is that graduation).
- `snippets/game/tilemap-collision.ts` — the `isSolidTile` predicate A* runs on.
- `patterns/game/squad-units/` — the followers/chasers whose approach steps become `chaseStepPathed`.
- `reference/typescript-examples/SUGGESTIONS.md` — when a mechanic "smells algorithmic," reach for a tested
  pure function like this rather than improvising.
