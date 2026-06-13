# Adapt-it prompt — HTML HUD overlay

Run this with your assistant to graft the HUD into your game cleanly instead of pasting it blind.

---

**Prompt:**

> Add the HTML HUD overlay from `vibe-companion-games/patterns/game/html-hud/` to my game.
> - Wrap my canvas + a `<div id="hud">` in a `<div id="stage">` in `index.html` (see the pattern's snippet).
> - Merge `hud.css` into my `web/src` stylesheet. If I already center/size the canvas, keep my version and
>   only add the `#hud` overlay rules. Make sure Tailwind is wired (`@tailwindcss/vite` + `@import "tailwindcss";`).
> - Put `hud.ts` next to my game entry. Rename `HudState`'s fields (`lives`/`score`/`gameOver`) to whatever
>   my Colyseus `room.state` actually exposes — don't invent fields the server doesn't send.
> - Call `renderHud(room.state)` from my Excalibur `game.on("postupdate", …)` so it refreshes every frame.
> - Do NOT introduce React for this. If my project somehow has React in the game package, flag it — that's
>   against the stack (`stack.md`).

**What to verify after:**

- The HUD updates live as game state changes (lose a life → a pip empties) — because it reads `room.state`
  every frame, not on an event.
- Clicks/keys still reach the game (the `#hud` has `pointer-events: none`).
- The HUD text is readable over the busiest part of your game background (that's what the dark fade is for).
- It reads the **server's** state. If you find the HUD reading a client-side variable the server doesn't own,
  that's the bug — fix it to read `room.state` (see `patterns/multiplayer/client-integration/`).
