# Pattern — Spawn director: populate off-screen, capped, in cohesive groups

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13. Keeps an open world
> populated without it feeling cheap or unbounded.

A small server loop that keeps enemies in the world by spawning them **off the player's screen**, under a
**hard population cap**, in **cohesive groups** (a "gang" of 3–4) rather than scattered singles.

## Where it sits

This is the **WHEN / WHERE / HOW MANY** of spawning. Its sibling, `../difficulty-director/`, is the **WHAT**
(which archetype/type a spawn becomes, from a closed list, by weighted rules). Use them together: the spawn
director decides it's time to drop a group at an off-screen point; the difficulty director decides what's in
it. Both are plain deterministic code — no model.

## The three rules that make it feel fair

> **1. Spawn off-screen.** Never pop an enemy into view. A spawn point must be **outside the camera's view
> rect plus a margin** (`isOffscreen`), so threats *arrive* — you see them walk in — instead of materializing
> on top of you. If the player isn't in this area at all, anywhere is fair game.

> **2. Cap the population.** A hard ceiling (`MAX`) keeps the screen readable, the difficulty bounded, and the
> simulation cheap. The director only spawns a new group when there's room for a **whole** one
> (`size > MAX - GROUP_MIN` → wait), so you never get a lone straggler padding the count.

> **3. Spawn in groups.** A cluster dropped at one point (`GROUP_OFFSETS` around a base) reads as a *gang
> arriving* — a single legible threat with its own composition (e.g. one ranged member + the rest melee).
> Scattered single spawns read as random litter and rob you of the "here they come" moment. This is also the
> natural seam for **coordinated** behaviour later (a director that moves the whole group as a unit).

## Files

- `spawn-director.ts` — pure: `isOffscreen`, `rollGroupSize`, `GROUP_OFFSETS`, plus a **sketch** of the
  room's cadence/cap/group-spawn loop and the off-screen point search.
- `adapt.prompt.md` — graft it onto your room.

## What you still need to wire

- **A cadence field** (`nextSpawnAt`) and constants: `MAX`, `GROUP_MIN`/`GROUP_MAX`, `GROUP_INTERVAL` (ms
  between groups), the camera `VIEW_W`/`VIEW_H` + `OFFSCREEN_MARGIN`.
- **`findOffscreenPoint()`** — try a handful of random points in the area; keep the first that is both
  **walkable** (your tile-collision check) and **off-screen** relative to the player. Snap each spawned
  member to walkable ground individually so a cluster near terrain still lands cleanly.
- **`spawnGroup()`** — pick a base point, roll a size clamped to the room left under the cap, place members
  around the base via `GROUP_OFFSETS`, and (optionally) route each member's *type* through the difficulty
  director. Seed one group on join so the world starts populated.

## Verify (scripted client, no browser)

- Every spawn lands **off-screen** (outside the view rect + margin) while you're in the area.
- The population rises to **`MAX` and holds** — it never exceeds the cap.
- Spawns arrive as **clusters** of `GROUP_MIN..GROUP_MAX` at one point, each with the intended composition
  (e.g. exactly one ranged member), not as scattered singles.

## Related

- `patterns/game/difficulty-director/` — the WHAT: which archetype/type each spawn becomes (closed list).
- `reference/viewport-streaming.md` — the camera/view rect the off-screen test is built on; *when* content
  re-rolls as the player moves.
- `snippets/game/tilemap-collision.ts` — the walkable check the point search needs.
- `patterns/game/squad-units/` — your own gang; the enemy group is its mirror image.
- `reference/principles-from-the-build.md` — "populate off-screen, in groups — arriving threats, capped."
