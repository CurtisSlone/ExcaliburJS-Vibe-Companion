# Procedural generation — generate with GUARANTEED invariants, don't hope

> Idiom-reading reference, not a paste-this snippet. The technique, when to reach for it, the pitfall —
> and where the build actually uses it.
>
> *Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.*

## The one idea

When you generate a level — a maze, a dungeon, a road network — there is almost always a property the
player needs that randomness alone won't give you. The classic one is **connectivity**: every room must be
reachable, or the player gets stuck and the run is unwinnable through no fault of their own.

The amateur move is to scatter walls/doors at random, run the level a few times, eyeball it, and ship.
That works until the seed that seals off the stairs ships to a player at 2am and there's no bug report,
just a quit.

The disciplined move is two-sided:

1. **GUARANTEE the invariant with an algorithm.** Don't roll dice and hope connectivity falls out — build
   the level *on top of* a structure that is connected by construction. For "every room reachable," that
   structure is a **spanning tree**.
2. **VERIFY the invariant with a test that runs across many seeds.** A spanning tree is connected on paper;
   prove your *implementation* is by flood-filling the generated result and asserting you reached every
   cell — for 50 different seeds, every CI run. Never eyeball solvability.

Generation is the one place where "it looked fine when I tried it" is a trap, because the failure is rare
and seed-dependent. The test is the whole point.

## The technique: a randomized spanning tree via union-find (randomized Kruskal)

A maze where every cell is reachable and there are no isolated pockets is exactly a **spanning tree** over
the grid graph: nodes are cells, edges are the walls you *could* knock through. A spanning tree touches
every node with no cycles — i.e. every cell connected, minimum doors. Randomize the edge order and you get
a different connected maze each seed.

The cheap, correct way to build one is **union-find** (a disjoint-set structure): walk the candidate edges
in random order, and open an edge only if its two cells aren't already connected. `union` returns false
when they're already in the same set, so you never add a redundant door — you get a tree.

```ts
// nodes = grid cells (cy*cols + cx); edges = walls between adjacent cells.
const parent = Array.from({ length: cols * rows }, (_, i) => i);
const find = (a: number): number => {            // path-compressing find
  while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; }
  return a;
};
const union = (a: number, b: number): boolean => {
  const ra = find(a), rb = find(b);
  if (ra === rb) return false;                   // already connected → don't open a door
  parent[ra] = rb;
  return true;                                   // newly joined → open this door
};

const open = new Set<string>();
for (const e of shuffle(allEdges(cols, rows), rng)) {   // random edge order = random maze
  const [a, b] = ends(e);
  if (union(a, b)) open.add(edgeId(e));          // spanning tree: every cell now reachable
}
```

That alone is a **perfect maze** — exactly one path between any two cells, which can feel claustrophobic.
Driftdelve then opens **"a few extra loops"**: after the tree is built, re-open a small fraction of the
still-closed edges (`rng() < 0.12`). Loops make the space feel like rooms instead of a hedge maze, and they
*cannot* break connectivity — you're only ever adding doors to an already-connected graph.

### The constrained variant — reshuffle part of the level while pinning the rest

Driftdelve's signature is a dungeon that re-rolls the parts you can't see (see
[`viewport-streaming.md`](viewport-streaming.md)). That needs a generator that keeps the rooms around the
players **exactly as they are** while reshuffling the off-screen ones — and *still* guarantees the whole
thing stays connected. The shape of that solution generalizes to any "regenerate part of a level in place"
problem:

1. **Pinned-open edges** are added first, and their cells `union`ed — they're fixed and already connect.
2. The **spanning tree runs only over the free edges** (neither pinned-open nor pinned-closed).
3. A **connectivity repair pass**: if the pins left a region cut off, walk the pinned-*closed* edges and
   `union` any that would reconnect two separate sets — opening the minimum needed to heal connectivity.
   (A pin is a preference; a sealed-off region is a bug. The repair makes the invariant win.)
4. Then the few extra loops, as before.

```ts
// 1. pinned-open edges stay open and connect their cells
for (const e of edges) if (fixedOpen.has(edgeId(e))) { open.add(edgeId(e)); union(...ends(e)); }
// 2. spanning tree over the FREE edges only
for (const e of shuffle(free, rng)) if (union(...ends(e))) open.add(edgeId(e));
// 3. REPAIR: open pinned-closed edges only where a region is still cut off
for (const e of shuffle(closed, rng)) if (union(...ends(e))) open.add(edgeId(e));
// 4. a few extra loops over free edges
for (const e of free) if (!open.has(edgeId(e)) && rng() < 0.12) open.add(edgeId(e));
```

The fully-fresh generator is just this with both pin sets empty — one code path, two callers.

## Verify it: flood-fill across many seeds (the test is non-negotiable)

The algorithm is connected *in theory*. Your code has off-by-ones, bitmask typos, and a `ends()` that might
swap an axis. Prove the **output** is connected: flood-fill (BFS/DFS) from one cell, following only open
doors, and assert you visited every cell. Then do it for 50 seeds, so a rare bad seed can't slip through.

```ts
const reachableCount = (doors, cols, rows) => {
  const seen = new Set(["0,0"]); const stack = ["0,0"];
  while (stack.length) {
    const [cx, cy] = stack.pop().split(",").map(Number);
    const d = doors.get(`${cx},${cy}`) ?? 0;
    const step = (nk, bit) => { if (d & bit && !seen.has(nk)) { seen.add(nk); stack.push(nk); } };
    if (cy > 0)        step(`${cx},${cy - 1}`, DOOR_TOP);
    if (cx < cols - 1) step(`${cx + 1},${cy}`, DOOR_RIGHT);
    if (cy < rows - 1) step(`${cx},${cy + 1}`, DOOR_BOTTOM);
    if (cx > 0)        step(`${cx - 1},${cy}`, DOOR_LEFT);
  }
  return seen.size;
};

it("connects every room across many seeds", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const doors = mazeDoors(cols, rows, mulberry32(seed));
    expect(reachableCount(doors, cols, rows)).toBe(cols * rows); // PROVE it, every seed
  }
});
```

Two more invariants Driftdelve's tests pin down, both worth copying:

- **Symmetry** — a door is a shared opening, so cell A's RIGHT door must equal cell B's LEFT door. A
  half-doorway (open one way, walled the other) is a generation bug the flood-fill might *not* catch.
  Assert `(A & DOOR_RIGHT) === (B & DOOR_LEFT)` across the grid.
- **Variety** — assert *not* every cell is open on all four sides. A maze where everything is open is
  trivially connected and trivially boring; the test guards against accidentally generating an empty field.
- For the constrained variant: assert connectivity holds **with pins set**, and that a pinned-open edge is
  actually honoured in the output.

Use a **seeded RNG** (e.g. `mulberry32`) in tests so a failure is reproducible — "seed 23 sealed the
bottom-right" is a bug you can fix; "it failed once on CI" is not.

## When to reach for this

- **Reach for a spanning tree** whenever generated content must be *fully traversable*: mazes, room
  graphs, road/river networks, tech trees, "every node reachable from spawn."
- **Reach for the constrained + repair variant** when you regenerate *part* of a level in place and must
  preserve both the untouched part and the global invariant (streaming worlds, partial re-rolls,
  player-placed structures you can't move).
- **Don't** reach for it for purely cosmetic scatter (grass tufts, torch flicker) — there's no invariant to
  protect, so plain randomness is correct and cheaper.

## The pitfall

The seductive failure is **"generate then validate then regenerate":** roll a random level, flood-fill it,
and if it's disconnected, throw it away and roll again. It feels safe but it's a gamble on a loop — as the
grid grows, the odds of a random layout being fully connected fall, and you can spin a long time (or, with
a retry cap, ship the bad one anyway). **Build on a structure that's connected by construction** so there's
nothing to reject. Keep the flood-fill as the *test*, not as a runtime filter.

Second pitfall: trusting the math and skipping the test because "a spanning tree is obviously connected."
The spanning tree is. Your bitmask-to-doors mapping, your edge enumeration, and your axis handling are
where the real bugs live — and they only show on certain seeds. The across-seeds flood-fill is what makes
this *engineering* instead of hope.

## Where the build uses it

- `server/src/sim/chunks.ts` — `mazeDoors` (fresh maze) and `mazeDoorsConstrained` (pinned + repair),
  union-find inline, the doors stored as a per-cell bitmask (`DOOR_TOP|RIGHT|BOTTOM|LEFT`).
- `server/src/sim/chunks.test.ts` — the flood-fill across 50 seeds, the symmetry check, the variety check,
  and the constrained-stays-connected check across 40 seeds.

## A second instance — a value-noise overworld (Warlord)

Same discipline, a different generator. Warlord's overworld isn't a maze — it's **value-noise** (fbm)
thresholded into water / grass / rock, with trees scattered on grass. Noise has no notion of "the doorway
must be reachable," so a lake can wall off a cave entrance. The guarantee-then-verify shape still applies:

- **Guarantee by construction:** after generating, **clear a disc** at the spawn and at every portal, then
  **carve an L-shaped corridor** connecting spawn → each portal. Now nothing important can be walled off,
  by construction — not by luck.
- **Verify across seeds:** flood-fill from spawn over walkable tiles and assert **every portal is reached**,
  across 40 seeds. (Same test shape as the maze, different generator.)

And the idea that makes the generated map *trustworthy* once it exists:

> **One source of truth for "the map."** The server generates the terrain, keeps it as a **row-major
> string**, and **syncs that string**. The client renders it; the server collides against it
> (`snippets/game/tilemap-collision.ts`). The thing you *see* is the thing that *blocks* you, by
> construction — no second copy of the map on the client, no client/server drift. Generate on the server,
> sync the artifact, never re-generate the "same" world on the client.

Where Warlord does it: `server/src/world/terrain.ts` (`generateOverworld` — noise + `clearDisc` + `carve`)
and `terrain.test.ts` (variety + the across-seeds reachability flood-fill). Pairs with
`patterns/game/world-areas/` (the portals it guarantees reachable).

### Biome sections — a size-relative grid that drives terrain AND spawning

To give one big noise-field *regions* (forest, marsh, mountains, an open battle-plain in the middle), lay a
small **section grid** over it — a 3×3 of named cells, each tagged with a biome — and make every cell
**size-relative** (`cell = worldSize / 3`), so it auto-scales when you grow the world (we grew Warlord's
overworld 1.5× by editing *one* size constant — sections, spawn, and portals all followed). The biome at a
tile is just which section it falls in; the noise is then thresholded **per biome** (plains: almost all grass;
mountains: lots of rock) so each region reads distinct while staying one generator. The same grid does
double duty for **spawning**: "the garrison holds the centre plains," "companies stand at the plains *edges*"
— `sectionAt(x,y)` and the plains rect drive placement, so the *map structure* and the *force structure*
share one source of truth. (Warlord: `server/src/world/sections.ts` — `buildSections` / `biomeAtCell` /
`sectionAt`; consumed by `terrain.ts` and the spawn director.)

## Related

- This maps to the companion's **algorithm reference**: the graph / spanning-tree (randomized Kruskal) and
  union-find idioms — see `reference/typescript-examples/SUGGESTIONS.md`
  (`data_structures/disjoint_set/` for union-find; the `graph/` folder for the tree/traversal cousins).
- [`viewport-streaming.md`](viewport-streaming.md) — *why* Driftdelve needs the constrained variant: it
  re-rolls off-screen chunks while pinning what the players can see.
- [`reference/principles-from-the-build.md`](principles-from-the-build.md) — the "guarantee-then-verify"
  discipline as a general rule.
- Workflow: `workflows/verify-server-logic.md` — running these pure-logic tests as the server gate.
