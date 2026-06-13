// Most-recently-pressed direction wins — the input nicety that makes top-down movement feel tight.
// Authored for the games companion, 2026-06-13. The direction-priority idiom is standard in top-down
// games (studied from a third-party demo's `DirectionQueue`, re-implemented clean — no code copied).
//
// THE PROBLEM: with naive "is left held? is right held?" booleans, holding two directions at once is
// ambiguous, and snapping between them feels mushy. THE FIX: keep a STACK of currently-held directions —
// the head is the active one. Hold Right, then tap Up → you face Up; release Up → you snap back to Right.
//
// This is for 4-direction (cardinal) movement, classic top-down style. For free 8-direction movement, keep the
// boolean-per-axis approach instead (see patterns/game/input-controller/) — last-press priority is a
// 4-direction concept.

export type Dir = "up" | "down" | "left" | "right";

export class DirectionQueue {
  private held: Dir[] = [];

  /** The active direction: the most recently pressed key still held, or null if none. */
  get direction(): Dir | null {
    return this.held[0] ?? null;
  }

  get isMoving(): boolean {
    return this.held.length > 0;
  }

  press(dir: Dir): void {
    if (!this.held.includes(dir)) this.held.unshift(dir); // newest goes to the front
  }

  release(dir: Dir): void {
    this.held = this.held.filter((d) => d !== dir);
  }
}

// --- Wiring it into Excalibur (pump it on key edges, read it each frame) ---------------------------------
//
// const dirs = new DirectionQueue();
// game.on("preupdate", () => {
//   const kb = game.input.keyboard;
//   for (const [key, dir] of [[Keys.Up, "up"], [Keys.Down, "down"], [Keys.Left, "left"], [Keys.Right, "right"]] as const) {
//     if (kb.wasPressed(key))  dirs.press(dir);
//     if (kb.wasReleased(key)) dirs.release(dir);
//   }
//   // SERVER-AUTHORITATIVE: send dirs.direction as the INTENT — the server moves you (it owns position).
//   // The controller only reports "what the player is asking for"; the server decides what happens.
//   room.send("move", { dir: dirs.direction });
// });
