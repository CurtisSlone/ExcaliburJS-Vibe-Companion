// Harvested from the Warlord build (the companion's worked example), 2026-06-14.
//
// A pure-ish draw function: give it a 2D context + the synced state + a world→map transform, and it paints
// the whole world into a corner canvas. It owns nothing — it just re-plots what the server already synced.
// No engine imports, no React (React fights the game loop — see stack.md). Call it once per render frame.

/** A generic synced entity. Use your own fields; only x/y are required. */
export interface MapEntity {
  x: number;
  y: number;
  band?: number; // strategic role/threat tier — drives the colour AND the dot size
  surrendered?: boolean; // neutralised → a distinct colour (no longer a threat)
}

export interface MinimapOpts {
  worldW: number; // overworld bounds (from your synced area — see patterns/game/world-areas/)
  worldH: number;
  mapW: number; // the canvas size, e.g. 208 × 156
  mapH: number;
  player: MapEntity; // you — drawn brightest, last (on top)
  allies: Iterable<MapEntity>; // your gang — one colour
  enemies: Iterable<MapEntity>; // the commander's forces — coloured BY band
}

// The strategic read, encoded as colour. The band field comes from your AI commander
// (see patterns/ai/closed-set-commander/) — these colours ARE how the player reads its disposition.
// Bigger band = bigger threat = bigger, hotter dot.
export const BAND_COLORS: Record<number, string> = {
  0: "#ef4444", // roaming        — loose red
  1: "#b91c1c", // garrison/edge  — dark red (a held reserve)
  2: "#fb923c", // hunting/interceptor — orange (incoming, watch it)
  3: "#fbbf24", // advancing company  — yellow
  4: "#c084fc", // battalion          — purple (the big push)
};
const SURRENDERED = "#34d399"; // green — neutral, no longer a threat
const ALLY = "#38bdf8"; // your gang — sky blue
const PLAYER = "#fde047"; // you — bright gold

/** World coords → map-rect coords. Pure: the only transform the minimap needs. */
export function toMap(x: number, y: number, o: MinimapOpts): [number, number] {
  return [(x / o.worldW) * o.mapW, (y / o.worldH) * o.mapH];
}

/** One dot. Kept trivially cheap — it runs for every entity, every frame. */
export function dot(ctx: CanvasRenderingContext2D, mx: number, my: number, color: string, r: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Threat tier → dot radius. Bigger formations read as bigger on the map. */
function radius(band?: number): number {
  return band === 4 ? 2.7 : band === 3 ? 2.4 : band === 2 ? 1.9 : 1.4;
}

/**
 * Paint the whole world into the map rect. Reads the SAME synced state your game already renders —
 * the minimap is a second VIEW, never a second source of truth. Clears, then plots every entity as a dot.
 */
export function drawMinimap(ctx: CanvasRenderingContext2D, o: MinimapOpts): void {
  // Clear + a dark backing so dots read over any game background.
  ctx.clearRect(0, 0, o.mapW, o.mapH);
  ctx.fillStyle = "#0c1018";
  ctx.fillRect(0, 0, o.mapW, o.mapH);

  // Enemies first, coloured by band so you can SEE the commander's disposition at a glance:
  // a cluster of orange converging on you is a hunting party; a wall of purple is a battalion.
  for (const e of o.enemies) {
    const color = e.surrendered ? SURRENDERED : BAND_COLORS[e.band ?? 0] ?? BAND_COLORS[0];
    const [mx, my] = toMap(e.x, e.y, o);
    dot(ctx, mx, my, color, radius(e.band));
  }

  // Your gang — one calm colour, so it never competes with the enemy read.
  for (const a of o.allies) {
    const [mx, my] = toMap(a.x, a.y, o);
    dot(ctx, mx, my, ALLY, 1.4);
  }

  // You — brightest, drawn last so you're always on top.
  const [px, py] = toMap(o.player.x, o.player.y, o);
  dot(ctx, px, py, PLAYER, 2.6);
}
