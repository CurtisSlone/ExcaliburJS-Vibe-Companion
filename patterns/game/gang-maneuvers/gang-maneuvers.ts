// Harvested from the Warlord build (the companion's worked example), 2026-06-14.
// Pure geometry, engine-agnostic, server-owned: the server runs the order each tick (pathfinding moves the
// soldiers, each keeps its own attack reflex), while the client just sends the order NAME from a key.
// Plain TypeScript, no engine imports — a maneuver only decides WHERE a soldier should stand.

// The CLOSED set of player-issued maneuvers. (The build handles "retreat" separately — a fall-back-and-rally
// order — so it isn't in this tactical set, but it's the same {order, until} machinery.)
export const GANG_MANEUVERS = ["scramble", "flank", "circle", "charge"] as const;
export type GangManeuver = (typeof GANG_MANEUVERS)[number];

// A timed order the server stores and runs until it expires.
export interface ManeuverOrder {
  order: GangManeuver;
  until: number; // ms timestamp; the server clears the order once now >= until
}

// Validate an incoming order against the closed list — anything off-list returns null and is ignored.
// This is the closed-set-commander discipline (../ai/closed-set-commander/) applied to the PLAYER: the legal
// action set is fixed and validated, whether the chooser is a model, a rule, or a keypress.
export function validateManeuver(s: unknown): GangManeuver | null {
  return typeof s === "string" && (GANG_MANEUVERS as readonly string[]).includes(s)
    ? (s as GangManeuver)
    : null;
}

interface Vec {
  x: number;
  y: number;
}

// --- tuning (px / ms) ---
const SCRAMBLE_RADIUS = 150; // how far each soldier explodes outward from the hero
const FLANK_SIDE = 130; // each wing stages this far off the hero→focus axis
const CIRCLE_RADIUS = 120; // ring radius for the orbit
const CIRCLE_ROT_SPEED = 1.4; // radians/sec the ring rotates
const GOLDEN_ANGLE = 2.399963229; // stable per-soldier heading → an even, non-clumping scatter

// scramble: explode outward from the hero on a STABLE per-soldier heading (golden angle), so the scatter is
// even and the gang re-forms cleanly afterward. No focus needed — this one ignores the shared target.
export function scrambleTarget(hero: Vec, slot: number): Vec {
  const a = slot * GOLDEN_ANGLE;
  return { x: hero.x + Math.cos(a) * SCRAMBLE_RADIUS, y: hero.y + Math.sin(a) * SCRAMBLE_RADIUS };
}

// flank: split into two wings (even slots one side, odd the other), each staged PERPENDICULAR to the
// hero→focus axis — your own pincer. Returns null with no focus.
// KEY LESSON: a soldier must reach its WING before it engages. If it engages on the way in, it melee-locks on
// the near side and the pincer never forms — so the goal here is the wing point, not the enemy.
export function flankTarget(hero: Vec, focus: Vec | null, slot: number): Vec | null {
  if (!focus) return null;
  const f = unit(focus.x - hero.x, focus.y - hero.y); // hero → focus
  const r = { x: -f.y, y: f.x }; // perpendicular: the flanking axis
  const side = slot % 2 === 0 ? 1 : -1;
  // stage just short of the focus along the axis, swung out to one side
  return { x: focus.x - f.x * 30 + r.x * side * FLANK_SIDE, y: focus.y - f.y * 30 + r.y * side * FLANK_SIDE };
}

// circle: a rotating ring AROUND the focus — the whole gang orbits one target together. Archers loose as they
// orbit. Returns null with no focus.
export function circleTarget(focus: Vec | null, slot: number, count: number, now: number): Vec | null {
  if (!focus) return null;
  const theta = (Math.PI * 2 * slot) / Math.max(1, count) + (now / 1000) * CIRCLE_ROT_SPEED;
  return { x: focus.x + Math.cos(theta) * CIRCLE_RADIUS, y: focus.y + Math.sin(theta) * CIRCLE_RADIUS };
}

// charge: everyone — melee AND archers — piles onto the ONE shared focus. An all-out focused rush (the room
// also bumps move speed while this order runs). Lightly fanned so they don't perfectly stack. Null with no focus.
export function chargeTarget(focus: Vec | null, slot: number, count: number): Vec | null {
  if (!focus) return null;
  const spread = (slot - (count - 1) / 2) * 12;
  return { x: focus.x + spread, y: focus.y };
}

function unit(dx: number, dy: number): Vec {
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

/* ----------------------------------------------------------------------------------------------------
 * THE central lesson — ONE shared focal target.
 *
 * Early versions had each soldier pick its OWN nearest enemy, so the gang never coordinated: a "circle"
 * clustered on whichever side each soldier happened to face, a "flank" split toward two different enemies.
 * The fix is a SHARED focal target — the HERO's nearest enemy — that the whole gang pivots on. Compute it
 * ONCE per tick and pass the same `focus` into every soldier's target function:
 *
 *   const focus = nearestEnemyTo(hero);            // ONE target for the whole gang (null if none)
 *   for (const s of allies) {
 *     const goal =
 *       order === "scramble" ? scrambleTarget(hero, s.slot)            // no focus needed
 *       : order === "flank"  ? flankTarget(hero, focus, s.slot)
 *       : order === "circle" ? circleTarget(focus, s.slot, allies.size, now)
 *       : order === "charge" ? chargeTarget(focus, s.slot, allies.size)
 *       : null;
 *     // goal === null (no valid focus) → fall back to the soldier's normal follow/auto-fight behavior.
 *   }
 *
 * A maneuver is a coordinated act, not four soldiers each soloing. The shared focus is what makes it one.
 * -------------------------------------------------------------------------------------------------- */
