# Adapt-it prompt — Tiled area renderer

Run this with your assistant to render an area's map from its synced terrain string.

---

**Prompt:**

> Add `snippets/game/tiled-area-renderer.ts` to my client rendering code.
> - Load my tileset(s) as `SpriteSheet`s.
> - When the player's `area` changes, call `disposeTiledArea(scene, prev)` then `buildTiledArea(area, opts)`
>   with the synced `{w, h, terrain}`. Add the returned `tileMap` and `overlays` to the scene; keep the
>   `BuiltArea` so I can dispose it next time.
> - In `floorFor(ch, cx, cy)`, map each terrain char to a tileset sprite; use `hashPick(cx, cy, variants)`
>   for ground that has variants so it doesn't shimmer. In `overlayFor`, return an above-floor sprite for
>   chars that are props (trees, torches).
> - Keep this purely presentational — the server owns the terrain string and collides against it; I only
>   render it.

**What to verify after:**

- The area renders from the synced terrain; switching areas tears down the old one and builds the new.
- Variant ground tiles are stable per cell (no shimmering between frames).
- Props (trees, etc.) draw above the floor and below the player.
- There's no second copy of the map on the client — it's rendering the server's string.
