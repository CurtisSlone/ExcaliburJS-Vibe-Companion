// Pure axis-aligned bounding-box collision for a top-down game. No Colyseus, no I/O — just
// geometry, so your room's hit detection is unit-testable. Run this on the SERVER: it owns
// positions, so it owns whether two things touched. The client never decides a collision.
//
// Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.

// A box centered at (x, y) with full width/height w/h (NOT top-left origin). Center-origin
// matches how Excalibur Actors and synced {x,y} positions work, so there's no +w/2 bookkeeping.
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

// True when two center-origin boxes overlap. Edge-touching (gap exactly 0) counts as a MISS,
// so two adjacent things don't register a phantom hit. Used for pickups, damage, projectile hits.
export function aabbOverlap(a: Box, b: Box): boolean {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
}

// Move `box` toward `to`, resolving against solid obstacles ONE AXIS AT A TIME — that's what
// gives you sliding along a wall instead of sticking to it. Try the X move; then try the Y move
// from the already-resolved X. Blocking both at once would glue the player to every wall corner.
//
// Solids the box ALREADY overlaps are ignored (the `blockers` filter): if a monster walks into
// you, or you spawn on top of something, you can still walk back OUT instead of getting frozen
// inside it. Without this, an overlap is a permanent trap.
export function slideMove(
  box: Box,
  to: { x: number; y: number },
  solids: Box[],
): { x: number; y: number } {
  const blockers = solids.filter((s) => !aabbOverlap(box, s));
  let x = box.x;
  let y = box.y;
  // X first...
  if (!blockers.some((s) => aabbOverlap({ x: to.x, y: box.y, w: box.w, h: box.h }, s))) x = to.x;
  // ...then Y from the resolved X — this ordering is what produces the slide.
  if (!blockers.some((s) => aabbOverlap({ x, y: to.y, w: box.w, h: box.h }, s))) y = to.y;
  return { x, y };
}

// TUNNELING CAVEAT: slideMove checks the DESTINATION, not the swept path. A single large step
// can jump clean over a thin wall without ever overlapping it. This is safe HERE because the
// per-tick step is tiny — at 60Hz and 160px/s the player moves ~2.7px/tick, far smaller than any
// wall, so the destination check never skips one. The guard is simply: keep steps small (call
// this every tick from a fixed-rate setSimulationInterval), don't accumulate a frame of input
// into one giant move. If you ever need big steps (fast projectiles through thin walls), switch
// to a swept/raycast check. collision.test.ts pins this with a "no tunneling at realistic steps" case.
