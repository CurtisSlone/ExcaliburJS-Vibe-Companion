# Adapt-it prompt — Overworld + sub-worlds (areas + portals)

Run this with your assistant to give your game an overworld you can leave to enter interiors (caves,
buildings, dungeons) and return from.

---

**Prompt:**

> Add the world-areas pattern from `vibe-companion-games/patterns/game/world-areas/` to my game.
> - Put `world-areas.ts` with my server code. Define my `world: AreaDef[]` — an overworld plus the
>   interiors I want, each with `portals` linking it to others. Give every interior at least one portal back,
>   and place each portal's `toX/toY` spawn CLEAR of the return portal.
> - In my authoritative room: store each player's `area` + `armed` (start joined players at the overworld
>   spawn, `armed: false`). Each tick, AFTER moving + colliding the player, call
>   `stepPortals(world, {area, x, y, armed}, PLAYER_SIZE)` and write the result back.
> - Sync the world once at `onCreate` into an `areas` map in my schema (id, kind, w, h, portals) so the
>   client can render any area — don't keep a second copy of the map on the client.
> - On the client: when `player.area` changes, rebuild the scene for that area; clamp the camera to the
>   area bounds and centre areas smaller than the viewport; draw portals as visible doorways.
> - Add unit tests for world integrity: no dead `to`, every interior has a way back, no spawn-on-portal.

**What to verify after:**

- Walking onto a doorway moves you to the other area at its spawn point — and you do NOT bounce straight
  back (the armed guard); you can immediately walk back through to return.
- A freshly-joined player who happens to spawn near a portal doesn't get yanked through it.
- The client renders only the area you're in, from synced data — there's no duplicated map on the client.
- A one-room interior (smaller than the screen) is centred, not scrolled to a corner.
- The world-integrity tests pass.
