// Projectiles — server-owned flying entities with a `side` that decides what they can hit.
// One system, reused by every faction (player, allies, enemies). Pure stepping here; the room owns the
// projectile map + per-projectile metadata (sketch at the bottom).
//
// Harvested from the Warlord build. Two ideas carry the whole pattern:
//   1. A projectile is AUTHORITY (it deals damage), so it lives on the server. The client renders a synced
//      position + a `kind` (which sprite/tint). It never decides a hit.
//   2. A `side` tag ("good" | "bad") is the entire friend/foe story. Good shots hit enemies; bad shots hit
//      the player + allies. No per-shooter collision code — just the tag.

export type Dir = "up" | "down" | "left" | "right";
export type Side = "good" | "bad";

// Synced (the client needs these to draw it): area, position, facing, and a cosmetic kind.
export interface ProjectileState {
  area: string;
  x: number;
  y: number;
  dir: Dir;
  kind: string; // e.g. "axe" (good) vs "axe-foe" (bad → client tints it red so incoming reads at a glance)
}

// NOT synced — the client doesn't need velocity, side, damage, or lifetime. Server-only metadata.
export interface ProjMeta {
  vx: number;
  vy: number;
  side: Side;
  dmg: number;
  dieAt: number; // ms timestamp; expire so a missed shot doesn't fly forever
}

const dirVec = (d: Dir): { x: number; y: number } =>
  d === "left" ? { x: -1, y: 0 } : d === "right" ? { x: 1, y: 0 } : d === "up" ? { x: 0, y: -1 } : { x: 0, y: 1 };

/** Build the velocity/metadata for a new shot. The room creates the synced entity and stores this beside it. */
export function makeProjMeta(dir: Dir, speed: number, side: Side, dmg: number, now: number, life: number): ProjMeta {
  const v = dirVec(dir);
  return { vx: v.x * speed, vy: v.y * speed, side, dmg, dieAt: now + life };
}

/** Does this projectile's box overlap an entity? (square hitbox; swap for your collision helper.) */
export function projHits(px: number, py: number, half: number, ex: number, ey: number, eHalf: number): boolean {
  return Math.abs(px - ex) <= half + eHalf && Math.abs(py - ey) <= half + eHalf;
}

/* ----------------------------------------------------------------------------------------------------
 * SKETCH — the room's per-tick projectile step (NOT pure; owns the maps + does damage).
 *
 * for each projectile p (with meta m):
 *   if (now >= m.dieAt) { remove(p); continue }
 *   p.x += m.vx * dt;  p.y += m.vy * dt;
 *   if (hitsWall(p) || outOfBounds(p)) { remove(p); continue }
 *   if (m.side === "good")  for each ENEMY e in p.area:       if (projHits(...)) { damageEnemy(e, m.dmg); remove(p); break }
 *   else  // bad           for each PLAYER/ALLY h in p.area:  if (projHits(...)) { hit(h, m.dmg); remove(p); break }
 *
 * SPAWNING — reuse the attack phase machine so a THROW is a committed swing, not a separate action:
 *   on a "shoot" intent: gate a cooldown, set phase = "windup" (same machine as melee), and on the
 *   windup→strike edge spawn the projectile instead of applying the melee hitbox. The wind-up animation
 *   comes free and is interruptible — get hit mid-windup and the throw is cancelled. Allies/enemies throw
 *   the same way from their AI (ranged units kite to a standoff, then fire). Only `side` + `kind` differ.
 * -------------------------------------------------------------------------------------------------- */
