// Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13.
//
// Per-tile collision against a tile grid, with axis-separated "slide along the wall" movement.
//
// The map is a grid of tiles; some are solid (walls, water, rock, trees). The player is an axis-aligned
// box. This blocks the box from entering a solid tile, and resolves a move ONE AXIS AT A TIME so you slide
// along an obstacle instead of sticking to it. Pure + framework-free → unit-test it directly.
//
// This is collision-vs-the-MAP. For collision between two moving entities, see `snippets/game/aabb-collision.ts`.
// Run this on the SERVER (it owns position); the client just renders the resulting position.

export type SolidAt = (cx: number, cy: number) => boolean; // is tile (col,row) solid? out-of-grid → true

// Build a SolidAt from a row-major terrain string — the shape a server typically generates and syncs (one
// source of truth: the client renders this string, the server collides against it).
export function solidFromString(
  terrain: string,
  cols: number,
  rows: number,
  solidChars: ReadonlySet<string>,
): SolidAt {
  return (cx, cy) => {
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return true; // outside the world counts as solid
    return solidChars.has(terrain[cy * cols + cx]);
  };
}

// Does a box (centre cx,cy; half-extent `half`) overlap ANY solid tile? A 20px box on 32px tiles can
// straddle up to two tiles per axis, so test the whole covered range (not just the centre tile).
export function boxHitsSolid(
  solid: SolidAt,
  tile: number,
  cx: number,
  cy: number,
  half: number,
): boolean {
  const minTx = Math.floor((cx - half) / tile);
  const maxTx = Math.floor((cx + half - 1e-4) / tile);
  const minTy = Math.floor((cy - half) / tile);
  const maxTy = Math.floor((cy + half - 1e-4) / tile);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (solid(tx, ty)) return true;
    }
  }
  return false;
}

// Resolve a desired move from `from` to `want`, axis by axis, so the box SLIDES along solids instead of
// stopping dead. Clamp `want` to the area's bounds before calling (or pass already-clamped values).
export function slideMove(
  solid: SolidAt,
  tile: number,
  from: { x: number; y: number },
  want: { x: number; y: number },
  half: number,
): { x: number; y: number } {
  let x = from.x;
  let y = from.y;
  if (!boxHitsSolid(solid, tile, want.x, y, half)) x = want.x; // try X at the current Y…
  if (!boxHitsSolid(solid, tile, x, want.y, half)) y = want.y; // …then Y at the (maybe-updated) X
  return { x, y };
}
