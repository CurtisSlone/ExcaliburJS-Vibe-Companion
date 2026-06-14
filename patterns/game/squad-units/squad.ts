// Squad units — allies that follow the player and auto-fight, plus player-commanded formations.
// Pure geometry here; the room owns the per-ally timers and runs the goal each tick (sketch at the bottom).
//
// Harvested from the Warlord build (run 2 of the dogfood loop). A "squad unit" is just another combat
// entity: it reuses the SAME phase machine + projectile system as the player and enemies (see
// ../melee-combat/ and ../projectiles/). The only new ideas are (1) a per-ally formation SLOT and
// (2) where that slot sits, which the formation functions below answer.

export type Dir = "up" | "down" | "left" | "right";
export type FormationMode = "column" | "wedge" | "line" | "surround";
export const FORMATIONS: FormationMode[] = ["column", "wedge", "line", "surround"];

const dirVec = (d: Dir): { x: number; y: number } =>
  d === "left" ? { x: -1, y: 0 } : d === "right" ? { x: 1, y: 0 } : d === "up" ? { x: 0, y: -1 } : { x: 0, y: 1 };

// Tuning — spacing of the shapes. Numbers, not cleverness: edit and re-feel.
const GAP = 30; // rank/file spacing
const LINE_GAP = 42; // lateral spacing for the abreast line
const LINE_BACK = 16; // how far the line trails the leader (so bodies don't overlap)

/**
 * Where ally `slot` stands relative to the leader, ORIENTED TO THE LEADER'S FACING — so "behind" and
 * "flank" track where you're heading, not a fixed compass. `count` centers the line/wedge.
 * `surround` has no static offset (it targets an enemy, see surroundRingPoint); it falls back to wedge.
 */
export function formationSlotOffset(mode: FormationMode, slot: number, count: number, facing: Dir): { x: number; y: number } {
  const fwd = dirVec(facing); // unit vector the leader faces
  const right = { x: -fwd.y, y: fwd.x }; // +90° → the leader's right
  const at = (f: number, r: number) => ({ x: fwd.x * f + right.x * r, y: fwd.y * f + right.y * r });
  if (mode === "column") return at(-GAP * (slot + 1), 0); // single file behind
  if (mode === "line") return at(-LINE_BACK, (slot - (count - 1) / 2) * LINE_GAP); // abreast
  // wedge (and the surround fallback): a V trailing the leader at the tip
  const rank = Math.floor(slot / 2) + 1;
  const side = slot % 2 === 0 ? 1 : -1;
  return at(-GAP * rank, GAP * 0.9 * rank * side);
}

/**
 * An evenly-spaced point on a ring around a target, so the squad ENCIRCLES one enemy instead of clumping
 * on the nearest side. Give melee a small radius (inside reach) and ranged a large one (inside throw range).
 */
export function surroundRingPoint(
  target: { x: number; y: number },
  slot: number,
  count: number,
  radius: number,
): { x: number; y: number } {
  const theta = (Math.PI * 2 * slot) / Math.max(count, 1);
  return { x: target.x + Math.cos(theta) * radius, y: target.y + Math.sin(theta) * radius };
}

/* ----------------------------------------------------------------------------------------------------
 * SKETCH — how the room uses these each tick (NOT pure; lives in your authoritative room).
 *
 * An ally's goal, in priority order:
 *   1. mid-attack/stagger? advance its phase machine (same as the player; see ../melee-combat/), hold still.
 *   2. formation === "surround" AND an enemy is near the LEADER? converge on that ONE enemy:
 *        const ring = surroundRingPoint(target, ai.slot, allies.size, isRanged ? R_RANGED : R_MELEE)
 *        move to `ring`; when in range (ranged) or near its ring slot (melee), fire the phase machine.
 *      (this overrides "each ally picks its own nearest" — that's what makes them encircle TOGETHER)
 *   3. an enemy in this ally's own engage range? chase + attack it (break formation to fight).
 *   4. else hold formation:
 *        const off = formationSlotOffset(formation, ai.slot, allies.size, leader.dir)
 *        move toward { leader.x + off.x, leader.y + off.y }
 *
 * Player commands the formation with a CLOSED set of hotkeys → send("formation", mode); the server validates
 * `FORMATIONS.includes(mode)` and stores it on synced state (the HUD mirrors it). Off-list values ignored —
 * the player's own commands stay a closed action set, same discipline as a server AI director.
 * -------------------------------------------------------------------------------------------------- */
