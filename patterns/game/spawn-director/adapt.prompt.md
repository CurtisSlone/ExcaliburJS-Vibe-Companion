# Adapt-it prompt — Spawn director (off-screen, capped, grouped)

Run this with your assistant to keep your world populated fairly.

---

**Prompt:**

> Add the spawn-director pattern from `vibe-companion-games/patterns/game/spawn-director/` to my game.
> - Put `spawn-director.ts` with my SERVER sim code.
> - Add a `nextSpawnAt` field and constants: `MAX` (population cap), `GROUP_MIN`/`GROUP_MAX`, `GROUP_INTERVAL`
>   (ms between groups), plus my camera `VIEW_W`/`VIEW_H` and an `OFFSCREEN_MARGIN`.
> - Each tick run a director: if `now < nextSpawnAt` return; if `enemies.size > MAX - GROUP_MIN` return (no
>   room for a full group); else spawn a group and set `nextSpawnAt = now + GROUP_INTERVAL` (or a short retry
>   if it failed).
> - `findOffscreenPoint()`: try ~40 random points in the area; keep the first that is walkable (my tile
>   collision) AND `isOffscreen(point - player, VIEW_W, VIEW_H, OFFSCREEN_MARGIN, playerInArea)`.
> - `spawnGroup()`: pick a base point, roll a size with `rollGroupSize(GROUP_MIN, GROUP_MAX, rng)` clamped to
>   the room left under `MAX`, and place members around the base via `GROUP_OFFSETS`, snapping each to
>   walkable ground. Make member 0 the ranged/leader and the rest melee (or route each type through my
>   difficulty director).
> - Seed one group on join so the world isn't empty.

**What to verify after:**

- Every spawn lands off-screen while I'm in the area (outside the view rect + margin).
- The population rises to `MAX` and holds — never exceeds the cap.
- Spawns arrive as clusters of `GROUP_MIN..GROUP_MAX` with the intended composition, not scattered singles.
