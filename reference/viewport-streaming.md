# Viewport streaming — a world bigger than the screen, owned by the server

> Idiom-reading reference, not a paste-this snippet. The technique, when to reach for it, the pitfall —
> and where the build actually uses it.
>
> *Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.*

## The one idea

When the playable world is bigger than what's on screen, you don't keep it all hot and you don't trust the
client to ask for what it needs. You divide the world into a **chunk grid**, and for each frame you compute
the set of chunks that should be **stable** — the ones any player can see, plus a small margin — on the
**server**. Chunks inside that set are kept as-is; chunks outside it are free to be cheap, unloaded, or (in
Driftdelve's case) regenerated.

This is the engine behind Driftdelve's signature "drifting dungeon": **whatever leaves every player's view
re-rolls before they see it again.** But the reusable core is plainer and applies to any large world:
*a server-owned chunk grid + a per-frame viewport-stability set is how you stream a world bigger than the
screen without the client ever peeking at — or driving — what it shouldn't.*

## The technique: chunk math + a stability set

**1. Tile the world into a grid and answer two questions purely.** No engine, no I/O — just arithmetic, so
it's unit-testable:

```ts
export const CHUNK  = { w: 320, h: 320 };       // a chunk, in world pixels
export const VIEW   = { w: 800, h: 450 };       // a client's viewport
export const MARGIN = 1;                          // keep this many extra chunks stable around each view

export const chunkKey = (cx: number, cy: number) => `${cx},${cy}`;

// which chunk a world point falls in
export function worldToChunk(x: number, y: number) {
  return { cx: Math.floor(x / CHUNK.w), cy: Math.floor(y / CHUNK.h) };
}

// every chunk key a player at (px,py) keeps stable: the chunks their VIEW rect overlaps,
// grown by MARGIN on every side, clamped to the world grid.
export function viewportChunkKeys(px: number, py: number, margin = MARGIN): string[] {
  const cx0 = clamp(Math.floor((px - VIEW.w / 2) / CHUNK.w) - margin, 0, GRID.cols - 1);
  const cx1 = clamp(Math.floor((px + VIEW.w / 2) / CHUNK.w) + margin, 0, GRID.cols - 1);
  const cy0 = clamp(Math.floor((py - VIEW.h / 2) / CHUNK.h) - margin, 0, GRID.rows - 1);
  const cy1 = clamp(Math.floor((py + VIEW.h / 2) / CHUNK.h) + margin, 0, GRID.rows - 1);
  const keys = [];
  for (let cy = cy0; cy <= cy1; cy++)
    for (let cx = cx0; cx <= cx1; cx++) keys.push(chunkKey(cx, cy));
  return keys;
}
```

The **margin** is what stops things popping in at the screen edge: you keep a ring of off-screen chunks
stable too, so by the time a chunk scrolls into view it was already settled.

**2. The server runs a `stable` / `dirty` bookkeeping pass each tick.** This is the whole drift, and it
generalizes to "load/unload" if you swap the re-roll for a load:

```ts
private stable = new Set<string>();   // chunks currently in some viewport (+margin)
private dirty  = new Set<string>();   // chunks that have left every viewport since last seen

private updateDrift() {
  // 1. union of EVERY player's viewport chunks — co-op stability is shared (see below)
  const next = new Set<string>();
  this.state.players.forEach((p) => {
    for (const k of viewportChunkKeys(p.x, p.y)) next.add(k);
  });

  // 2. a chunk coming back into view that went dirty while away → re-roll it now
  for (const k of next) {
    if (!this.stable.has(k) && this.dirty.has(k)) { this.rerollChunk(k); this.dirty.delete(k); }
  }
  // 3. a chunk that just left every viewport → mark dirty (re-rolls next time it's seen)
  for (const k of this.stable) { if (!next.has(k)) this.dirty.add(k); }

  this.stable = next;
}
```

The crucial property: **only chunks that are off every screen ever change.** A chunk re-rolls in step 2
*before* it re-enters view, never while on screen — so nothing ever pops or rearranges in front of a
player. They walk back the way they came and it's a different room, but they never *saw* it change.

**3. Co-op stability is the UNION of both players' viewports.** That single `forEach` accumulating into one
`next` set is the whole co-op rule: a chunk is stable if it's in *anyone's* view. So one player can "pin" a
corridor by watching it while the other loops back — teamwork becomes sightlines. The same union is how a
streaming co-op world avoids unloading a region one player still needs. No special-casing; it falls straight
out of "stable = union of viewports."

## The regeneration is just procedural-gen on the dirty set

Driftdelve's re-roll has two halves, both deferred to other reference docs because the *streaming* model
above is the reusable part:

- **Re-pick each dirty chunk's content** from player state — the director picks the room archetype (see
  [`../patterns/game/difficulty-director/`](../patterns/game/difficulty-director/)).
- **Reshuffle the maze, but only off-screen edges.** Edges touching a truly-visible chunk (margin = 0) are
  pinned; everything off-screen is free to reshuffle, and a connectivity repair guarantees no region ever
  seals off. That's the constrained spanning tree in
  [`procedural-generation.md`](procedural-generation.md) — the reason that constrained variant exists at all
  is *this* streaming model.

## When to reach for this

- **Reach for a chunk grid + stability set** whenever the world is bigger than one screen and you want to
  bound how much is hot at once, or you want regions to load/unload/regenerate as players move: open-world
  streaming, infinite/large procedural maps, fog-of-war reveals, server-authoritative scrolling worlds.
- **Reach for the union-of-viewports** the moment there's more than one camera in the same world (co-op,
  split-screen sharing one simulation, spectators).
- **Don't reach for it** for a single-screen game (arena, board, one fixed room) — there's no off-screen, so
  there's nothing to stream. It's pure overhead there.

## The pitfall

The pitfall is letting the **client** decide what's stable or asking it "what can you see?" In an
authoritative multiplayer game (Colyseus), the server owns world truth: it computes the stability set from
the players' server-side positions and streams clients only what they're told. If the client drives
visibility, a modified client can peek at — or pin, or re-roll — chunks it shouldn't, and in a regenerating
world that's a cheat (scout the unseen, fish for a good room). Keep `updateDrift` server-side; clients
render what arrives in state and nothing more. (See [`../patterns/multiplayer/colyseus-room/`](../patterns/multiplayer/colyseus-room/)
— the server owns the schema; clients are mirrors.)

Second pitfall: **forgetting the margin** and re-rolling/loading exactly at the screen edge — you'll see
chunks visibly pop or change one tile before they scroll off. The 1-chunk margin (and the margin=0 "truly
visible" check used when pinning maze edges) is what buys the settle-before-seen guarantee.

## Where the build uses it

- `server/src/sim/chunks.ts` — `CHUNK`/`GRID`/`MARGIN`, `worldToChunk`, `chunkKey`, `viewportChunkKeys`
  (pure chunk math, no Colyseus).
- `server/src/rooms/DungeonRoom.ts` — `updateDrift` (the `stable`/`dirty` sets, the union over players,
  re-roll-on-return), and `remazeRerolled` (pins on-screen edges, reshuffles off-screen ones).

## Related

- [`procedural-generation.md`](procedural-generation.md) — what the dirty chunks regenerate *into*, and why
  the constrained-with-repair maze generator exists (this streaming model is its only caller).
- [`../patterns/multiplayer/colyseus-room/`](../patterns/multiplayer/colyseus-room/) — the authoritative
  room that owns the chunk state; clients mirror it.
- [`../patterns/game/difficulty-director/`](../patterns/game/difficulty-director/) — picks each re-rolled
  chunk's content from player state.
- [`reference/principles-from-the-build.md`](principles-from-the-build.md) — "the server owns game truth."
