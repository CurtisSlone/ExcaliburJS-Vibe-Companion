// Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13.
//
// The OVERWORLD / SUB-WORLD model: one server, many AREAS, linked by PORTALS.
//
// An AREA is a self-contained space (the overworld, or an interior like a cave / building / dungeon).
// A PORTAL is a trigger box that, when you stand on it, moves you to another area at a spawn point.
// Caves, buildings, dungeons are NOT special cases — they're "just another area + a portal."
//
// The server owns which area you're in (and collision + transitions). The area/portal data is also synced
// to the client so it can render whichever area you're standing in — single source of truth, no duplicated
// map data. This file is PURE (no engine, no Colyseus) so the transition logic is unit-testable.

export interface PortalDef {
  x: number; // centre of the trigger box, in the area's coordinates
  y: number;
  w: number;
  h: number;
  to: string; // target area id
  toX: number; // spawn point in the target area…
  toY: number; // …place it CLEAR of the return portal, or you bounce straight back (see stepPortals)
}

export interface AreaDef {
  id: string;
  kind: string; // "overworld" | "cave" | "building" | … — drives the tileset / generation
  w: number; // area bounds in px
  h: number;
  portals: PortalDef[];
}

const overlaps = (
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number,
): boolean =>
  Math.abs(ax - bx) * 2 < aw + bw && Math.abs(ay - by) * 2 < ah + bh;

export function getArea(world: AreaDef[], id: string): AreaDef | undefined {
  return world.find((a) => a.id === id);
}

// Which portal (if any) a `size`-wide player box centred at `pos` is standing on, in `area`. Pure.
export function portalHit(
  area: AreaDef,
  pos: { x: number; y: number },
  size: number,
): PortalDef | null {
  for (const p of area.portals) {
    if (overlaps(pos.x, pos.y, size, size, p.x, p.y, p.w, p.h)) return p;
  }
  return null;
}

// The state a player carries for transitions: which area, where, and whether they're "armed".
export interface PortalState {
  area: string;
  x: number;
  y: number;
  // `armed` = ready to trigger a portal. Two linked portals would otherwise ping-pong you forever:
  // you arrive on portal B, which immediately sends you back to A, which sends you to B… The fix is to
  // arrive DISARMED and only re-arm once you've stepped clear of every portal. Start a freshly-joined
  // player disarmed too (they may spawn on a portal). This is the "armed anti-bounce guard".
  armed: boolean;
}

// Resolve portal transitions for one player, given the area they're in. Pure: returns the next state.
// Call it each tick AFTER you've moved + collided the player. `world` is the area list; `size` the player box.
export function stepPortals(world: AreaDef[], state: PortalState, size: number): PortalState {
  const area = getArea(world, state.area);
  if (!area) return state;
  const portal = portalHit(area, state, size);
  if (!portal) {
    return { ...state, armed: true }; // stepped clear of all portals → re-arm
  }
  if (!state.armed) {
    return state; // on a portal but disarmed (we just arrived here) → do nothing
  }
  return { area: portal.to, x: portal.toX, y: portal.toY, armed: false }; // travel, arrive disarmed
}
