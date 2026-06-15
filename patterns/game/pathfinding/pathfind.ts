// Grid A* pathfinding (pure). Units chase goals in a straight line; when terrain sits between them and the
// goal they stall, so long approaches route through this instead. 8-connected, no diagonal corner-cutting.
//
// Tile-space and engine-free: the caller supplies `isSolid(cx, cy)` (true = blocked / out of bounds) and the
// start/goal tile coords; we return the tile path (start..goal inclusive), or [] if there's no route.

export interface TileNode {
  cx: number;
  cy: number;
}

const ORTHO = 10;
const DIAG = 14;
const keyOf = (cx: number, cy: number) => cx * 100000 + cy;

// A tiny binary min-heap over (f-score, tile). Keeps A* near-linear instead of an O(n²) open-list scan.
class MinHeap {
  private a: { f: number; cx: number; cy: number }[] = [];
  get size() {
    return this.a.length;
  }
  push(f: number, cx: number, cy: number) {
    const a = this.a;
    a.push({ f, cx, cy });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): { f: number; cx: number; cy: number } {
    const a = this.a;
    const top = a[0];
    const last = a.pop() as { f: number; cx: number; cy: number };
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let s = i;
        if (l < a.length && a[l].f < a[s].f) s = l;
        if (r < a.length && a[r].f < a[s].f) s = r;
        if (s === i) break;
        [a[s], a[i]] = [a[i], a[s]];
        i = s;
      }
    }
    return top;
  }
}

// The closest non-solid tile to (gx,gy) within `radius` rings (so a goal that lands on a wall/water still
// yields a reachable target). Returns null if everything nearby is solid.
function nearestOpen(
  isSolid: (cx: number, cy: number) => boolean,
  gx: number,
  gy: number,
  radius = 4,
): TileNode | null {
  if (!isSolid(gx, gy)) return { cx: gx, cy: gy };
  for (let r = 1; r <= radius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; // ring only
        if (!isSolid(gx + dx, gy + dy)) return { cx: gx + dx, cy: gy + dy };
      }
    }
  }
  return null;
}

const NEIGHBORS: [number, number, number][] = [
  [1, 0, ORTHO],
  [-1, 0, ORTHO],
  [0, 1, ORTHO],
  [0, -1, ORTHO],
  [1, 1, DIAG],
  [1, -1, DIAG],
  [-1, 1, DIAG],
  [-1, -1, DIAG],
];

/**
 * A* from (sx,sy) to (gx,gy) over a tile grid. Returns the tile path including both ends, or [] if no route
 * (or the budget runs out). If the goal tile is solid, routes to the nearest open tile instead.
 */
export function findPath(
  isSolid: (cx: number, cy: number) => boolean,
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  maxExpansions = 16000, // headroom for a large overworld; long blocked paths still bail to a straight line
): TileNode[] {
  if (isSolid(sx, sy)) return []; // we're inside a wall — nothing sane to do
  if (sx === gx && sy === gy) return [{ cx: sx, cy: sy }];
  if (isSolid(gx, gy)) {
    const near = nearestOpen(isSolid, gx, gy);
    if (!near) return [];
    gx = near.cx;
    gy = near.cy;
    if (sx === gx && sy === gy) return [{ cx: sx, cy: sy }];
  }

  const h = (cx: number, cy: number) => {
    const dx = Math.abs(cx - gx);
    const dy = Math.abs(cy - gy);
    return ORTHO * (dx + dy) + (DIAG - 2 * ORTHO) * Math.min(dx, dy); // octile distance
  };

  const open = new MinHeap();
  const gScore = new Map<number, number>();
  const came = new Map<number, number>();
  const closed = new Set<number>();
  const start = keyOf(sx, sy);
  gScore.set(start, 0);
  open.push(h(sx, sy), sx, sy);
  const goalKey = keyOf(gx, gy);

  let expansions = 0;
  while (open.size && expansions < maxExpansions) {
    const cur = open.pop();
    const ck = keyOf(cur.cx, cur.cy);
    if (closed.has(ck)) continue;
    closed.add(ck);
    expansions++;

    if (ck === goalKey) {
      // reconstruct
      const path: TileNode[] = [];
      let k: number | undefined = ck;
      while (k !== undefined) {
        path.push({ cx: Math.floor(k / 100000), cy: k % 100000 });
        k = came.get(k);
      }
      return path.reverse();
    }

    const g = gScore.get(ck) as number;
    for (const [dx, dy, cost] of NEIGHBORS) {
      const nx = cur.cx + dx;
      const ny = cur.cy + dy;
      if (isSolid(nx, ny)) continue;
      // no diagonal corner-cutting: both orthogonal neighbors must be open
      if (dx !== 0 && dy !== 0 && (isSolid(cur.cx + dx, cur.cy) || isSolid(cur.cx, cur.cy + dy))) continue;
      const nk = keyOf(nx, ny);
      if (closed.has(nk)) continue;
      const ng = g + cost;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng);
        came.set(nk, ck);
        open.push(ng + h(nx, ny), nx, ny);
      }
    }
  }
  return []; // no path within budget
}
