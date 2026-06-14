// Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13.
//
// Render an area's tile map from a synced terrain string. Pure presentation: the server owns the terrain
// (and collides against it); this just paints it. Pairs with `patterns/game/world-areas/` (rebuild this when
// the player changes area) and `snippets/game/tilemap-collision.ts` (the server side of the SAME string).
//
// You supply two callbacks: `floorFor` (which tileset sprite a cell gets) and optional `overlayFor` (an
// above-floor sprite for a cell — a tree, a torch). Returns the TileMap + the overlay Actors so you can
// remove them when the area changes.

import { Actor, type Graphic, TileMap, vec } from "excalibur";

export interface AreaView {
  w: number; // area size in px
  h: number;
  terrain: string; // row-major chars, one per tile (the server-synced map)
}

export interface TiledAreaOptions {
  tile: number; // px per tile
  floorFor: (ch: string, cx: number, cy: number) => Graphic | undefined; // floor sprite for a cell
  overlayFor?: (ch: string, cx: number, cy: number) => Graphic | undefined; // optional above-floor sprite
  floorZ?: number; // default -10 (under everything)
  overlayZ?: number; // default -1 (over floor, under the player)
}

export interface BuiltArea {
  tileMap: TileMap;
  overlays: Actor[];
}

export function buildTiledArea(area: AreaView, opts: TiledAreaOptions): BuiltArea {
  const cols = Math.ceil(area.w / opts.tile);
  const rows = Math.ceil(area.h / opts.tile);
  const tileMap = new TileMap({
    pos: vec(0, 0),
    tileWidth: opts.tile,
    tileHeight: opts.tile,
    columns: cols,
    rows,
  });
  tileMap.z = opts.floorZ ?? -10;

  const overlays: Actor[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ch = area.terrain[y * cols + x] ?? " ";
      const cell = tileMap.getTile(x, y);
      const floor = opts.floorFor(ch, x, y);
      if (cell && floor) cell.addGraphic(floor);

      const overlay = opts.overlayFor?.(ch, x, y);
      if (overlay) {
        const a = new Actor({
          pos: vec(x * opts.tile + opts.tile / 2, y * opts.tile + opts.tile / 2),
          z: opts.overlayZ ?? -1,
        });
        a.graphics.use(overlay);
        overlays.push(a);
      }
    }
  }
  return { tileMap, overlays };
}

// Deterministic per-cell pick — use it inside `floorFor` so variant tiles (4 kinds of grass) are STABLE
// per cell instead of shimmering every frame. Same (cx,cy) → same choice, forever.
export function hashPick<T>(cx: number, cy: number, choices: readonly T[]): T {
  let h = (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return choices[h % choices.length];
}

// Tear down a previously built area (call before building the next one on an area change).
export function disposeTiledArea(scene: { remove: (a: unknown) => void }, built: BuiltArea | null): void {
  if (!built) return;
  scene.remove(built.tileMap);
  for (const a of built.overlays) a.kill();
}
