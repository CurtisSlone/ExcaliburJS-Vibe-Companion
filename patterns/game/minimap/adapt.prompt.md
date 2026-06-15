# Adapt-it prompt — Minimap / war-map

Run this with your assistant when a strategic mechanic is invisible — the player can't tell the AI is
reacting to them. The minimap makes the commander's disposition legible: you *see* the hunting party converge.

---

**Prompt:**

> Add the minimap / war-map from `vibe-companion-games/patterns/game/minimap/` to my game.
> - Put `minimap.ts` next to my game entry and import `drawMinimap`.
> - Add a fixed-position `<canvas id="minimap">` overlay in the **bottom-right** corner (~208×156,
>   `image-rendering: pixelated`, `pointer-events: none`, a low `z-index` over the canvas but under modals).
>   Append it to my `#stage` wrapper and grab its 2D context once.
> - Call `drawMinimap(ctx, opts)` **every render frame** from my Excalibur `game.on("postupdate", …)`. Pass
>   the world bounds (`worldW`/`worldH` from my synced overworld area), the canvas size, and my **synced**
>   entities — `player`, `allies`, `enemies` — straight from `room.state`. Don't build a second copy of where
>   units are; the map reads the same state the game renders.
> - Make sure each enemy carries its strategic **role/band** field. Map it through `BAND_COLORS` so units are
>   coloured by role (roaming/garrison/hunting/advancing/battalion) and bigger threats get bigger dots — the
>   colours are the whole point. If my enemies don't have a `band`, that field has to come from the server's
>   commander first (`patterns/ai/closed-set-commander/`).
> - Add an **M-key toggle** that flips a boolean and persists it to `localStorage`. When off, hide the canvas
>   and return early — don't draw.
> - Do NOT introduce React for this, and do NOT let the minimap read a client-side variable the server
>   doesn't own. It reads `room.state`, same as the HUD (`patterns/game/html-hud/`).

**What to verify after:**

- The map updates live as units move — because it reads `room.state` every frame, not on an event.
- You can read the commander's intent from colour + clustering alone: orange dots converging = a hunting
  party incoming; a wall of purple = a battalion. If every enemy is the same colour, the `band` field isn't
  being set — fix that on the server, not the map.
- M toggles the map and the choice survives a reload (it's in `localStorage`). When off, nothing draws.
- Clicks/keys still reach the game (the canvas has `pointer-events: none`).
- It reads the **server's** state. If the map ever disagrees with the main view, you've grown a second source
  of truth — that's the bug (see `patterns/game/world-areas/` for where the bounds come from).
