# Adapt-it prompt — Screen stack (title / pause / menus)

Run this with your assistant to add a title screen, a pause menu, and game screens over a live game.

---

**Prompt:**

> Add the screen-stack pattern from `vibe-companion-games/patterns/game/screen-stack/` to my game.
> - Put `screen-stack.ts` with my client code. Create a `ScreenStack<MyScreen>(onShow, onPause)` where
>   `onShow(top)` shows/hides my DOM overlays and `onPause(p)` sends a `pause` message to the room.
> - Build each screen as a plain DOM + Tailwind/CSS overlay over the canvas (NO React — html-hud rule),
>   following `reference/ui-ux-principles.md` (semantic buttons, one primary, visible focus, Escape +
>   backdrop close, empty states for screens whose systems don't exist yet).
> - Flow: `reset("title")` at boot; "Enter" → `resume()` + join the room; Esc → `open("pause")`; hotkeys
>   open inventory/character/options; `back()` on Esc/backdrop/Back; Quit-to-title → `reset("title")`.
> - Server pause: add a `paused` flag to my room, early-return `step()` when set, and an
>   `onMessage("pause", …)` the client toggles.
> - Suppress game input when `stack.depth > 0` OR a non-modal chat input is focused; send a "stop" intent
>   when a screen opens.
> - Make CHAT a NON-modal corner overlay (not a screen): Enter/click focuses it, the input `stopPropagation`s
>   its keys, Enter sends, Esc/blur closes, and it never pauses.
> - Use `DisplayMode.FitScreen` at a clean internal resolution so the canvas fills the window crisply; keep
>   class names literal (or use plain CSS) so the Tailwind build scans them — grep the built CSS to confirm.

**What to verify after:**

- Opening any screen PAUSES the world (enemies + timers freeze) and suppresses input; closing resumes.
- Chat does NOT pause: you can type while the game runs; typing doesn't move you or trigger hotkeys; Esc
  closes it.
- Escape, backdrop click, and Back all close screens; focus lands on the first control; Quit-to-title and
  re-enter works cleanly.
- The canvas fills the window and stays crisp; the menus are styled (their classes shipped in the CSS).
