# Pattern — HTML HUD overlay (no React in the game)

> Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.

Your hearts, score, timer, and game-over banner are **plain DOM positioned over the canvas** — Tailwind
for styling, one function that re-renders from game state each frame. **Not React.**

The game world (the canvas) is owned by Excalibur and repaints ~60×/second. The HUD is regular HTML
floating on top of it. They're two layers in one page: `#game` (the canvas) and `#hud` (a `<div>` over it).

## The rule that matters most

> **No React inside the game package.** React's reconciliation model is built for "re-render when state
> changes"; a game changes state 60 times a second, so React fights the loop and burns frames. Instead, the
> HUD is a `<div>` you overwrite with a single `setHud(html)` call from inside the game loop — driven by the
> **server's** state, like everything else. DOM is plenty fast when you write to it once per frame.

This is the games version of "simulation state ≠ UI state": the simulation lives in the canvas/server, the
HUD just *reflects* it.

## Files

- `hud.ts` — `setHud()` (write the overlay) + `renderHud(state)` (build the HTML from game state, incl. a
  centered game-over banner). Call `renderHud(room.state)` from your engine's `postupdate`.
- `hud.css` — the layer setup: a centered `#stage` wrapper, the `#hud` overlay, the readability fade. Uses
  Tailwind (`@import "tailwindcss"`) for the utility classes in the markup.
- `index.html` (snippet below) — the canvas + HUD wrapper.

## The layout (index.html)

```html
<body>
  <!-- #stage is sized to the canvas and centered; the HUD is an absolute overlay over the canvas top -->
  <div id="stage">
    <canvas id="game"></canvas>
    <div id="hud"></div>
  </div>
  <script type="module" src="/src/main.ts"></script>
</body>
```

Excalibur renders into `#game` (`new Engine({ canvasElementId: "game" })`); `#hud` sits on top with
`position: absolute` and `pointer-events: none` so clicks fall through to the game.

## What you still need to wire

- **Tailwind** via the Vite plugin (`@tailwindcss/vite` + `@import "tailwindcss";` in your CSS) — the same
  setup the scaffold gives `web/`. The utility classes in `renderHud` (`text-rose-400`, etc.) come from there.
- **A state shape to read.** `renderHud` takes whatever your Colyseus `room.state` exposes (a counter, a
  score, a `gameOver` flag). Rename fields to yours.
- **Call it every frame** from the render loop: `game.on("postupdate", () => renderHud(room.state))`. It's
  cheap — you're writing one `innerHTML` per frame, and the browser only repaints what changed.

## Related

- `patterns/multiplayer/client-integration/` — where `room.state` comes from (the HUD reads it).
- `snippets/game/state-render-mirror.ts` — the same idea for the *canvas* (mirror state → Actors); the HUD
  is the DOM half of that same "client renders, never owns" principle.
- `reference/ui-ux-principles.md` — run its checklist before you call a HUD/menu done.
- `stack.md` — the "plain DOM + Tailwind overlay, no React in the game package" decision, with the why.
