// Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13.
//
// Melee attacks as a SERVER-SIDE PHASE MACHINE: windup → strike → recover. Only `strike` has a live damage
// hitbox. The `windup` is the exposed pull-back — a hit landed during it CANCELS the swing (the caller flips
// the attacker to a `stagger`). `recover` is committed but harmless. This is what makes attacks readable and
// interruptible. Pure + framework-free → unit-test it directly; the room runs the timeline each tick.
//
// The SAME machine drives the player (fast swing) and enemies (a slower, telegraphed one) — only the three
// durations differ. The attack is an EFFECT on the world, so it lives on the server (the authority); the
// client just requests it and renders the synced phase. (See colyseus-room: "intents carry modifiers".)

export type Dir = "up" | "down" | "left" | "right";
export type Phase = "idle" | "windup" | "strike" | "recover" | "stagger" | "dead";

export interface Box {
  x: number; // centre
  y: number;
  w: number;
  h: number;
}

// Which phase of a swing are we in, `elapsed` ms after it began, given its three durations? ("idle" once
// it's over.) One function for every attacker — pass the player's fast timings or an enemy's slow telegraph.
export function phaseAt(elapsed: number, windup: number, strike: number, recover: number): Phase {
  if (elapsed < windup) return "windup";
  if (elapsed < windup + strike) return "strike";
  if (elapsed < windup + strike + recover) return "recover";
  return "idle";
}

export const isAttackPhase = (p: Phase): boolean => p === "windup" || p === "strike" || p === "recover";

// The melee hitbox: a `size` box, `reach` px in front of (x,y) along `dir`. Centre-based.
export function meleeHitbox(x: number, y: number, dir: Dir, reach: number, size: number): Box {
  const dx = dir === "left" ? -reach : dir === "right" ? reach : 0;
  const dy = dir === "up" ? -reach : dir === "down" ? reach : 0;
  return { x: x + dx, y: y + dy, w: size, h: size };
}

// Centre-origin AABB overlap (edge-touching is a miss). Use it to test the hitbox against a target box.
export function boxesOverlap(a: Box, b: Box): boolean {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
}

export function hitboxHits(box: Box, target: { x: number; y: number }, targetSize: number): boolean {
  return boxesOverlap(box, { x: target.x, y: target.y, w: targetSize, h: targetSize });
}

// --- How the room runs it (sketch; the room owns the per-attacker `elapsed` + timers) -------------------
//
// On an "attack" intent (and only if phase === "idle"): set phase = "windup", elapsed = 0, dir = facing.
//
// Each tick, for an attacking entity:
//   elapsed += dtMs;
//   const next = phaseAt(elapsed, WINDUP, STRIKE, RECOVER);
//   if (phase === "windup" && next === "strike") applyHit(meleeHitbox(x, y, dir, REACH, SIZE)); // once
//   phase = next;  // becomes "idle" when the swing ends
//
// To interrupt: when a target is HIT, if its phase === "windup" → set it to "stagger" (its swing is cancelled
// before the strike). During strike/recover it's committed (the swing still lands) — a fair, readable rule.
// Move slower while any attack phase is active by riding a flag on the move intent (the server scales speed).
