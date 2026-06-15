# Adapt-it prompt — Grid pathfinding (A* + clear-line-or-route)

Run this with your assistant when units get stuck on terrain chasing a goal in a straight line.

---

**Prompt:**

> Add the pathfinding pattern from `vibe-companion-games/patterns/game/pathfinding/` to my game.
> - Put `pathfind.ts` with my SERVER sim code (it's pure — `findPath(isSolid, sx, sy, gx, gy)` over a tile
>   grid, returns tile waypoints). Keep it engine-free.
> - Add a `paths` map (unit id → cached route) and a `chaseStepPathed(unit, goal, speed, dt, key, grid, now)`
>   helper that is a DROP-IN for my `chaseStep`: if the goal is close OR there's a clear line of sight (sample
>   the segment against my tile-collision check), go straight; otherwise follow a cached A* path of tile-centre
>   waypoints, recomputed when stale (~500ms) / the goal moved tiles / it's consumed. The last waypoint heads
>   to the real goal for a smooth finish.
> - Use my existing tile-walkability predicate for `isSolid` (out-of-bounds = solid).
> - Replace `chaseStep` with `chaseStepPathed` ONLY at long-range APPROACH steps (follow-into-formation,
>   chase-an-enemy, charge). Leave orbit/flee/wander/lunge as straight steps.
> - Delete a unit's entry from `paths` when it dies.
> - Size `maxExpansions` to my map; a path that exceeds it returns `[]` and the wrapper falls back to straight.
> - Unit-test `findPath` with ASCII maps: straight line, route around a wall, no-path → [], start==goal,
>   goal-on-solid → nearest open, no diagonal corner-cut.

**What to verify after:**

- A unit whose goal sits behind a wall arcs around it instead of grinding into it.
- Followers don't get left behind when the leader rounds an obstacle.
- `findPath` tests pass; the cheap straight-line path still runs on open ground (no per-frame A* when clear).
