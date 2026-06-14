# Pattern — Overworld + sub-worlds (areas linked by portals)

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13. Fills a gap: the
> companion had the *authoritative room* and *viewport streaming* (one big world), but not the
> **discrete-areas** world shape — an overworld you leave to enter caves, buildings, dungeons, and return.

A world made of **areas** (the overworld + interiors) linked by **portals** (doorways). The server owns
which area you're in and your position; the area/portal data is synced so the client renders whichever area
you're standing in. Entering a cave or a shop is not a special case — it's *another area + a portal*.

## The two ideas that matter most

> **1. Areas are data; the transition is a pure function.** `portalHit(area, pos, size)` and
> `stepPortals(world, state, size)` are pure and testable — no engine, no Colyseus. The room just calls
> `stepPortals` each tick after moving the player, and applies the returned `{area, x, y, armed}`. Adding a
> dungeon is adding an entry to the `world` array + a portal that points at it. No new code paths.

> **2. The "armed" anti-bounce guard.** Two linked doorways will ping-pong you forever (you arrive on
> portal B → it sends you to A → A sends you back to B → …). The fix: **arrive disarmed**, and only **re-arm
> once you've stepped clear of every portal**. Freshly-joined players also start disarmed (they might spawn
> on a portal). This one boolean is the whole fix — it's in `PortalState.armed` and `stepPortals`.

A third, smaller invariant worth keeping: **place each spawn point clear of its return portal** (`toX/toY`),
so even the very first frame after arriving you're not overlapping the door home. Test it (below).

## Files

- `world-areas.ts` — `AreaDef` / `PortalDef` (the data model), `getArea`, the pure `portalHit`, and
  `stepPortals` (the transition + armed guard). All pure → unit-test it directly.
- `adapt.prompt.md` — graft it into your authoritative room + client.

## What you still need to wire

- **On the server (your `colyseus-room`):** keep your `world: AreaDef[]`. Each tick, after you move +
  collide the player, call `stepPortals(world, {area, x, y, armed}, PLAYER_SIZE)` and write the result back
  onto the player. Store `armed` server-side (a `Map<sessionId, boolean>` or a schema field). On join, set
  the player into the overworld spawn with `armed: false`.
- **Sync the world once.** Mirror `world` into your synced state (an `areas` MapSchema of `{id, kind, w, h,
  portals}`) so the client can render any area without a second copy of the map. It's static — sync it at
  `onCreate`.
- **On the client:** when the synced `player.area` changes, (re)build the scene for that area (see
  `snippets/game/tiled-area-renderer.ts`). Clamp the camera to the current area's bounds, and **centre**
  areas smaller than the viewport (a one-room cave shouldn't scroll). Draw the portals as visible doorways.

## The world-integrity test (don't skip it)

These are cheap and catch the bugs that feel random in-game. Assert, across your `world`:

- **No dead portals** — every `portal.to` names a real area.
- **A way back** — every non-overworld area has at least one portal (you can always leave).
- **No spawn-on-portal** — for each portal, its destination `(toX, toY)` does NOT overlap a portal in the
  destination area (the armed guard handles the rest, but don't tempt it).

## Related

- `patterns/multiplayer/colyseus-room/` — the room that owns areas + calls `stepPortals` (server authority).
- `snippets/game/tiled-area-renderer.ts` — render the area the player is in from its synced terrain.
- `snippets/game/tilemap-collision.ts` — per-tile collision *within* an area (walls/water block you).
- `reference/viewport-streaming.md` — the *other* world shape (one big continuous world, chunked). Areas vs
  chunks: pick areas when the world is a set of distinct, bounded rooms; chunks when it's one seamless field.
