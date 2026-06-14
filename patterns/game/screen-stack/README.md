# Pattern — Screen stack: title / pause / menus over a live game

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13. The menu-state layer
> that sits on top of `html-hud` (which is the *always-on* HUD; this is the *screens* that open over it).

A game needs a **title screen**, a **pause menu**, and screens like options / inventory / character — without
turning into a tangle of booleans. Model them as a **stack**: the top of the stack is the visible screen,
opening one pauses the world, closing the last resumes. Plus the distinction that keeps it honest: a
**modal screen pauses**; a **non-modal overlay (chat) does not** — it only suppresses input while focused.

## The ideas that matter most

> **1. Pause is real, and the server owns it.** A modal screen sends a **`pause`** to the room, whose
> `step()` early-returns — freezing enemies *and every timer* (so cooldowns don't tick behind the menu). The
> client only *requests* the pause; the server performs it. Solo + local → there's no one to grief, so a
> client-driven pause is fine; the point is the **sim still owns the freeze** (you didn't fork a second
> "paused" truth on the client).

> **2. Modal vs non-modal is the whole design.** A **modal** screen (pause, inventory) covers the game,
> pauses it, and takes focus. A **non-modal** overlay (a Diablo-style chat log in the corner) does NOT pause
> and does NOT block — it sits over the running game and only **suppresses game input while its text field is
> focused**. So you get two distinct "ignore input" reasons: `stackDepth > 0` (a paused screen) and
> `chatFocused` (typing, world still live). Don't collapse them into one flag.

> **3. The screens are DOM, not the canvas.** Build them as plain DOM + Tailwind/CSS overlays over the canvas
> (the html-hud rule: **no React in the game**). The stack is a few lines (`screen-stack.ts`); the DOM is
> yours.

## Files

- `screen-stack.ts` — `ScreenStack<S>`: `open` / `back` / `resume` / `reset` + `top` / `depth`, with two
  callbacks (`onShow` to render the top screen, `onPause` to pause the sim). Framework-agnostic.
- `adapt.prompt.md` — graft it in.

## What you still need to wire

- **The flow.** `reset("title")` at boot (the title is the base of the stack). On "Enter", `resume()` +
  join the room. `open("pause")` on Esc; `open("inventory")` on a hotkey; `back()` on Esc / backdrop click /
  a Back button; `resume()` on the Resume button; `reset("title")` on Quit-to-title.
- **Input suppression** in your game loop: `if (!room || stack.depth > 0 || chatFocused) return;` — skip
  reading/sending input when a screen is up *or* the chat input is focused. When opening a screen, send a
  single "stop" intent so the player doesn't coast.
- **Server pause.** A `paused` flag on the room; `step()` returns early when set; an `onMessage("pause", …)`
  the client toggles. (Coerce it like any intent.)
- **The non-modal chat overlay.** A persistent corner element; **Enter or click focuses** the input; the
  input **`stopPropagation`s** its keydowns so typing never reaches the game hotkeys/engine; **Enter** sends,
  **Esc / blur** closes. It is NOT in the stack and never pauses.
- **Accessibility + feel** (per `reference/ui-ux-principles.md`): semantic `<button>`s, one amber primary per
  screen, visible focus, Escape + backdrop close, and an **empty state** for screens ahead of their systems
  (an inventory with no items yet *says so*).

## Two build gotchas worth keeping

- **Dynamic Tailwind classes don't get scanned.** If you build classNames as strings in `.ts`, the Tailwind
  build still scans `.ts` source — but only **literal** class strings it can see. Concatenating fragments can
  drop classes from the bundle (the screen renders unstyled). Either keep the classes as literals, or (what
  Warlord did for the framed look) use **plain CSS classes** in `style.css` for the panel/button/slot frame.
  Always grep the built CSS for a couple of your classes to confirm they shipped.
- **Crisp pixel scaling to fill the window.** A tiny fixed canvas wastes the screen. Use Excalibur's
  `DisplayMode.FitScreen` at a clean internal resolution (Warlord: 960×540 → exactly 2× on a 1080p display)
  so it scales up while staying crisp (`pixelArt: true`). The DOM overlays ride on the canvas wrapper
  (`#stage`), so they track the scaled canvas; the menus stay a fixed, readable size.

## Related

- `patterns/game/html-hud/` — the always-on HUD this layers on top of (same DOM-over-canvas, no-React rule).
- `patterns/multiplayer/colyseus-room/` — where the `paused` flag + `step()` early-return live.
- `reference/ui-ux-principles.md` — the pre-flight checklist for every screen (focus, Escape, empty states).
