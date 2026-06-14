// Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13.
//
// A tiny stack of "screens" (overlays) on top of live gameplay — title, pause, options, inventory, character.
// MODAL screens pause the game: opening the first one pauses, closing the last resumes. This owns only the
// stack logic; YOUR code owns the DOM (build overlays as plain DOM + Tailwind — no React; see html-hud) and
// the pause (the server early-returns its `step()` on a flag the client toggles via a "pause" message).
//
// NOT every overlay is a screen: a chat/log overlay is NON-modal — it does NOT pause, it only suppresses
// game input while its text input is focused. Handle those separately (see the README).

export class ScreenStack<S extends string> {
  private stack: S[] = [];

  constructor(
    private onShow: (top: S | null) => void, // render this overlay (null = nothing → back to gameplay)
    private onPause: (paused: boolean) => void, // pause/unpause the server sim (no-op when not in a game)
  ) {}

  get top(): S | null {
    return this.stack[this.stack.length - 1] ?? null;
  }
  get depth(): number {
    return this.stack.length;
  }

  open(s: S): void {
    this.stack.push(s); // push a screen on top (a menu button, a hotkey)
    this.sync();
  }
  back(): void {
    this.stack.pop(); // Escape / backdrop click / a Back button
    this.sync();
  }
  resume(): void {
    this.stack = []; // clear every overlay → return to gameplay
    this.sync();
  }
  reset(base: S | null): void {
    this.stack = base ? [base] : []; // e.g. reset(["title"]) at boot / on "quit to title"
    this.sync();
  }

  private sync(): void {
    this.onShow(this.top);
    this.onPause(this.top !== null); // a modal screen is up ⇔ paused
  }
}

// The game loop should skip reading input when a screen is open OR a non-modal overlay input is focused:
//
//   if (!room || stack.depth > 0 || chatFocused) return; // (also `mode !== "playing"` before joining)
//
// `stack.depth > 0` → a modal screen (the world is also PAUSED server-side). `chatFocused` → a non-modal
// overlay is being typed into (the world keeps RUNNING; we just don't drive the player). Two different
// states, two different reasons to ignore input — keep them distinct.
