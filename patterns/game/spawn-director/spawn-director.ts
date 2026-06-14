// Spawn director — keep the world populated OFF-SCREEN, capped, in cohesive GROUPS (not scattered singles).
// Pure placement helpers here; the room owns the cadence + the entity creation (sketch at the bottom).
//
// Harvested from the Warlord build. This is the WHEN/WHERE/HOW-MANY of spawning. It pairs with the
// difficulty-director (the WHAT): the director picks what an encounter is; this puts it on the map fairly.
//
// Three rules make spawning feel fair instead of cheap:
//   1. Spawn OFF-SCREEN — never pop an enemy into the player's view. (camera rect + a margin)
//   2. CAP the population — a hard ceiling so the world stays readable and the sim stays bounded.
//   3. Spawn in GROUPS — a cohesive cluster (a "gang") reads as an arriving threat, not random litter.

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Is a point off the player's screen? True when it's outside the camera's view rect plus a margin (so an
 * enemy can't appear at the very edge and slide in). If the player isn't in this area, everything is "off".
 */
export function isOffscreen(px: number, py: number, viewW: number, viewH: number, margin: number, playerInArea: boolean): boolean {
  if (!playerInArea) return true;
  return Math.abs(px) >= viewW / 2 + margin || Math.abs(py) >= viewH / 2 + margin;
}

// A loose cluster around a drop point — one offset per group member (member 0 is the "anchor"/leader).
export const GROUP_OFFSETS = [
  { x: 0, y: 0 },
  { x: -36, y: 10 },
  { x: 36, y: 10 },
  { x: 0, y: 40 },
];

/** A random size in [min, max] — how many members this group spawns (clamp to room left under the cap). */
export function rollGroupSize(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/* ----------------------------------------------------------------------------------------------------
 * SKETCH — the room's spawn director (NOT pure; owns cadence + entity creation).
 *
 * each tick:  spawnDirector(now)
 *   if (now < nextSpawnAt) return;
 *   if (state.enemies.size > MAX - GROUP_MIN) return;     // no room for a FULL group yet → wait
 *   nextSpawnAt = now + (spawnGroup() ? GROUP_INTERVAL : RETRY_SOON);
 *
 * spawnGroup():
 *   const base = findOffscreenPoint();                    // random walkable point, isOffscreen(...) true
 *   if (!base) return false;
 *   const n = Math.min(rollGroupSize(GROUP_MIN, GROUP_MAX, rng), MAX - state.enemies.size);
 *   for (let i = 0; i < n; i++) {
 *     const off = GROUP_OFFSETS[i] ?? { x: 0, y: 0 };
 *     spawnEnemyAt(base.x + off.x, base.y + off.y, i === 0 ? "ranged" : "melee");  // each snapped to walkable
 *   }
 *   return n > 0;
 *
 * findOffscreenPoint():  try N random walkable points; keep the first where isOffscreen(point - player, ...)
 *   is true (compute relative to the player's position when they're in this area). null if none found.
 *
 * Seed the gang at onJoin so the world isn't empty. Tune MAX / GROUP_MIN..MAX / GROUP_INTERVAL by playtest.
 * For WHAT each spawn becomes (archetype/type), feed it through patterns/game/difficulty-director/.
 * -------------------------------------------------------------------------------------------------- */
