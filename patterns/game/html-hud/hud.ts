// HTML HUD overlay — plain DOM, no React. Harvested from the Driftdelve build, 2026-06-13.
//
// The HUD is a <div> over the canvas. You overwrite it once per frame from game state. That's it —
// no component tree, no virtual DOM, no reconciler racing the game loop.
//
// Wire it up:  game.on("postupdate", () => renderHud(room.state))

const hud = document.getElementById("hud");

/** Write the overlay. One innerHTML per frame is fine — the browser only repaints what changed. */
export function setHud(html: string): void {
  if (hud) hud.innerHTML = html;
}

// The shape the HUD reads — whatever your Colyseus room.state exposes. Rename to yours.
interface HudState {
  lives: number; // a shared counter (Driftdelve: hearts)
  score: number;
  gameOver: boolean;
}

const MAX_LIVES = 3;

// A tiny helper: full + empty pips. Swap for sprites/emoji as you like.
function pips(n: number): string {
  const full = "♥".repeat(Math.max(0, n));
  const empty = "♡".repeat(Math.max(0, MAX_LIVES - n));
  return `<span class="text-rose-400">${full}</span><span class="text-slate-600">${empty}</span>`;
}

/** Build the HUD HTML from game state. Called every frame; reads, never owns. */
export function renderHud(s: HudState): void {
  const bar =
    `<span class="text-amber-300">YourGame</span> &nbsp; ` +
    `${pips(s.lives)} &nbsp; ` +
    `<span class="text-slate-300">score ${s.score}</span>`;

  // A centered overlay banner — fixed to the viewport, pointer-events:none so it never blocks input.
  const banner = s.gameOver
    ? `<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none">
         <div style="text-align:center">
           <div style="font-size:2rem;color:#f06a8b;font-weight:700">GAME OVER</div>
           <div style="color:#9aa4b2;margin-top:.25rem">score ${s.score}</div>
         </div>
       </div>`
    : "";

  setHud(bar + banner);
}
