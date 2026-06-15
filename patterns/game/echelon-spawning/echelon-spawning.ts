// Harvested from the Warlord build (the companion's worked example), 2026-06-14.
//
// Pure + engine-agnostic + server-owned: the SERVER decides force levels from ONE threat number; no
// Colyseus/room/engine coupling lives here. Plain TypeScript, no imports. The room owns spawning + the
// per-tick advance; these are the deterministic functions it calls.
//
// This is the evolution of spawn-director (../spawn-director/) from "fill a body quota" into a force
// STRUCTURE. Two ideas:
//   1. SIZE ↔ MOBILITY tradeoff — three echelons. A platoon is small + FAST; a company is medium + slow;
//      a battalion is large + crawling. Size buys power but costs you the ability to be everywhere.
//   2. ONE `threat` number drives ALL force levels — and it counts every player-side fighter, so it's
//      multiplayer-ready for free (more players ⇒ higher threat ⇒ bigger response, no extra code).

/** The three force levels. floor = base body count; scale = how fast size grows with player strength;
 *  speedMul = mobility while ADVANCING (1.0 = full speed, lower = slower to arrive). */
export type Echelon = "platoon" | "company" | "battalion";

export const ECHELON: Record<Echelon, { floor: number; scale: number; speedMul: number }> = {
  platoon: { floor: 4, scale: 0.12, speedMul: 1.0 }, // small + FAST — skirmishers / interceptors; they chase
  company: { floor: 8, scale: 0.25, speedMul: 0.45 }, // medium + slow-while-advancing — the anvil; holds edges
  battalion: { floor: 18, scale: 0.45, speedMul: 0.3 }, // large + crawling — the heavy reserve from the keep
};

/**
 * How many bodies this gang spawns. Size scales UP from a low floor with the player's `strength` (your army
 * size / level — whatever you measure power by), plus a little jitter so two gangs of a kind aren't twins.
 */
export function unitSize(kind: Echelon, strength: number, rng: () => number): number {
  const e = ECHELON[kind];
  return e.floor + Math.floor(strength * e.scale) + Math.floor(rng() * 3);
}

/** Clamp to an integer in [lo, hi]. The one helper the count functions share. */
export const clampInt = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Math.floor(v)));

/**
 * THE headline. One number that everything else reads off.
 * `fighters` = count of ALL player-side combatants on the field (the player(s) + their allies/gang).
 * `tier` = how far the player has advanced (1 = fresh). Counting *all* combatants is what makes this
 * multiplayer-ready for free: a second player or a bigger gang raises `threat`, so the response grows with
 * no new code. In single-player it's just "you + your gang + your progress."
 */
export function threatLevel(fighters: number, tier: number): number {
  return fighters + (tier - 1) * 2;
}

// --- Factor-driven force levels: pure, clamped functions of the single `threat` number ------------------

/** Patrol density — roaming platoons that wander the interior. Grows slowly, capped at 4. */
export const roamingWanted = (threat: number): number => clampInt(1 + threat / 9, 1, 4);

/** Hunters — interceptor platoons that get sent at you specifically. Grows slower, capped at 3. */
export const interceptorsWanted = (threat: number): number => clampInt(1 + threat / 11, 1, 3);

/** Gate: commit a company "hammer" once you're established (a major, occasional commitment). */
export const commitsCompanyHammer = (threat: number): boolean => threat >= 14;

/** Gate: deploy a battalion from the home base once you're dominating (a rare, heavy statement). */
export const deploysBattalion = (threat: number): boolean => threat >= 22;

/**
 * Mobility rule — apply ONLY while a unit is ADVANCING (moving toward you, not yet engaged). Once it's in
 * contact, hand it back your normal combat speed. So a company you can *see coming* and reposition around;
 * a platoon (speedMul 1.0) actually chases. This is the size↔mobility tradeoff made physical.
 */
export function advanceSpeed(baseSpeed: number, kind: Echelon): number {
  return baseSpeed * ECHELON[kind].speedMul;
}

/* ----------------------------------------------------------------------------------------------------
 * Tiny worked example (pure) — what one threat number turns into. Cross-check it in your head:
 *
 *   forceMix(10): { roaming: 2, interceptors: 1, hammer: false, battalion: false }  // early — just patrols
 *   forceMix(22): { roaming: 3, interceptors: 3, hammer: true,  battalion: true  }  // dominating — all-in
 */
export function forceMix(threat: number) {
  return {
    roaming: roamingWanted(threat),
    interceptors: interceptorsWanted(threat),
    hammer: commitsCompanyHammer(threat),
    battalion: deploysBattalion(threat),
  };
}
