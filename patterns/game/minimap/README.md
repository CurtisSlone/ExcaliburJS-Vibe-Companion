# Pattern — Minimap / war-map: a canvas overlay that reads synced state

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-14. A strategic mechanic
> only lands if it's **legible**: the minimap is what makes "the AI is reacting to me" readable. It's a plain
> `<canvas>` over the game that reads the **same synced world state** and **colour-codes units by role**.

A corner `<canvas>` that paints the whole world — you, your gang, and the commander's forces — as coloured
dots, redrawn every frame from the state the server already synced. Watch a cluster of orange dots converge
on you and you *see* the hunting party before it arrives. That legibility is the feature.

## The two ideas that matter most

> **1. Render the SAME synced state you already have.** The minimap is a second **view**, never a second
> source of truth. `drawMinimap(ctx, opts)` takes your synced `player` / `allies` / `enemies` and the world
> bounds — the identical state your main canvas renders. No new data, no client-side copy of where units are.
> If the map ever disagrees with the game, you've grown a second truth — that's the bug.

> **2. Colour and scale encode the strategic read.** Each enemy's `band` (its role/threat tier from the AI
> commander) maps to a colour and a dot size: roaming red · garrison dark-red · hunting orange · advancing
> yellow · battalion purple — bigger threats, bigger dots. The player is bright gold, your gang one calm
> blue, the surrendered a neutral green. **The colours ARE the strategic read** — that's the whole point of
> the pattern. (Never *only* colour — pair it with size/position so it survives colour-blindness; see
> `reference/ui-ux-principles.md` §3.)

## Files

- `minimap.ts` — `drawMinimap(ctx, opts)` (clear → plot every entity as a dot) plus the helpers it's built
  from: `toMap` (world→map transform), `dot` (one cheap circle), and the `BAND_COLORS` map (role → colour).
  Pure-ish: hand it a 2D context + the synced state and it paints. No engine, no React.
- `adapt.prompt.md` — graft it into your game: add the corner canvas, call the draw fn each frame, wire the
  M-key toggle.

## Wiring it up (the wrapper)

The pattern is the draw function; you own three small bits of glue — the canvas, the render-tick call, and a
toggle.

```ts
import { drawMinimap } from "./minimap";

// 1) A fixed corner canvas, made once. pointer-events:none so clicks fall through to the game.
const mm = document.createElement("canvas");
mm.id = "minimap";
mm.width = 208;
mm.height = 156;
document.getElementById("stage")?.appendChild(mm);
const mmCtx = mm.getContext("2d")!;

// 2) A toggle, persisted. M flips it; when off, we just don't draw.
let minimapOn = localStorage.getItem("game.minimap") !== "0";
window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() !== "m") return;
  minimapOn = !minimapOn;
  localStorage.setItem("game.minimap", minimapOn ? "1" : "0");
});

// 3) Each render frame, draw from the SAME synced state your game renders.
game.on("postupdate", () => {
  const ow = room.state.areas.get("overworld"); // the world bounds — see patterns/game/world-areas/
  mm.style.display = minimapOn && ow ? "block" : "none";
  if (!minimapOn || !ow) return;
  drawMinimap(mmCtx, {
    worldW: ow.w,
    worldH: ow.h,
    mapW: mm.width,
    mapH: mm.height,
    player: room.state.players.get(room.sessionId),
    allies: room.state.allies.values(),
    enemies: room.state.enemies.values(), // each carries its `band` from the commander
  });
});
```

The CSS box (drop into your stylesheet):

```css
#minimap {
  position: fixed;
  right: 12px;
  bottom: 12px;
  width: 208px;
  height: 156px;
  image-rendering: pixelated; /* crisp dots, no blur */
  pointer-events: none; /* clicks fall through to the game */
  z-index: 5; /* over the canvas, under any modal */
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 4px;
}
```

## What you still need to wire

- **The world bounds.** `worldW`/`worldH` come from your synced overworld area (`patterns/game/world-areas/`).
  Sync them once at `onCreate`; they're static. Don't hard-code a size that can drift from the real map.
- **A `band` on each enemy.** The colours are only meaningful if the server sets each unit's role/tier. That
  field comes from your commander (`patterns/ai/closed-set-commander/`). No band → everything's the same red,
  and the strategic read is gone.
- **Call it every frame** from the render loop (`game.on("postupdate", …)`). It's cheap — a `clearRect` plus
  one `arc` per unit. When the toggle is off, return early and don't draw at all.

## Related

- `patterns/game/html-hud/` — the **sibling DOM overlay**: same "client renders, never owns" idea, in HTML
  instead of a canvas. The minimap is the canvas half of that same discipline.
- `patterns/game/world-areas/` — where `worldW`/`worldH` come from: the world bounds the map scales to (and
  why you only draw entities in the area you're standing in).
- `patterns/ai/closed-set-commander/` — the strategic **roles** the colours make legible. The commander picks
  from a closed action set and tags each unit with a `band`; the minimap turns that into something the player
  can see.
- `reference/ui-ux-principles.md` — run its checklist (esp. "never rely on colour alone") before you call the
  map done.
