# Principles from the build

> Harvested from the Driftdelve build — a 2-player browser dungeon crawler stood up end-to-end as the
> companion's worked example, 2026-06-13. These are the load-bearing *engineering* habits that recurred at
> every step. The patterns/snippets implement them; this is the *why* they all point back to.

This is the difference between **vibe coding** (generate a demo, hope it works) and **vibe engineering**
(generate a product you understand, own, and can prove works). The build was fast — but it was fast
*because* of these, not in spite of them.

---

## 1. The server owns the truth; the client renders it

Every feature — movement, scoring, monsters, projectiles, walls, the drifting map, the difficulty director
— followed the same shape: the client sends an **intent** (a keypress, a "throw"), the server **validates
and simulates**, the schema **broadcasts** the result, and the client **mirrors** it onto Actors and DOM.
The client never decides a position, a score, or an outcome.

Why it's non-negotiable in multiplayer: the moment a client owns any truth, a cheater (or just a desynced
co-op partner) can rewrite it. It's also *simpler* — one place to reason about, one place to test.

→ `patterns/multiplayer/colyseus-room/` · `snippets/game/state-render-mirror.ts` · `patterns/game/html-hud/`
· `reference/client-authoritative-p2p.md` (the model we deliberately reject, and why)

## 2. Simulation is pure functions; Actors/DOM render the result

Movement, collision, monster steering, maze generation, the director — all **pure functions** of
`(state, input, dt)`, with no I/O, no clock, no randomness they aren't handed. The Colyseus room *composes*
them on its tick; Excalibur *draws* their output. That split is the only reason a real-time game had **38
unit tests** that run in 400ms.

The tell that you've broken it: a `Date.now()` or `Math.random()` inside the function you want to test. Pass
those in.

→ `patterns/game/core-loop/` · `snippets/game/aabb-collision.ts`

## 3. Verify, don't vibe — and you can verify a server without a browser

Nothing was called "done" because it looked done. Every claim was a passing test or a **headless assertion**:
a throwaway `colyseus.js` client that drove the real server and checked the synced state ("held right 0.5s →
server x rose ~speed·dt", "left a room and returned → it re-rolled", "walked into a wall → never overlapped
it"). The browser screenshot was the *visual* sanity check on top, never the proof.

→ `workflows/verify-server-logic.md` (correctness) + `workflows/playtest.md` (feel) — you need both.

## 4. No AI unless the decision is genuinely judgment-shaped — and even then, prefer plain code

Monster chase, the re-roll, the difficulty "director": all look like places you'd reach for AI. None used it.
Chase is two lines of vector math; the director is weighted rules over player state. They're deterministic,
unit-testable, zero-latency, and — the kicker — they **cannot return an option that doesn't exist** (the
director returns an *index into a fixed list*; there's no `DRAGON_LAIR` failure mode to guard).

When AI *does* earn its place, it's for the genuinely fuzzy judgment call — and then it's a **teaching
exhibit you measure**, not a thing you trust: ask a local model to pick from a closed list, then count how
often it wanders off it. That measured invalid-pick rate *is* the ceiling of prompt-only AI (companion rule 5).

→ `patterns/game/difficulty-director/` (the no-AI Director) vs `patterns/ai/local-ai-classify/` (the measured
ceiling) · `reference/enemy-ai-as-geometry.md`

## 5. Fun before features — build in the right order

The order was **scaffold → core loop on colored rectangles → make it fun for 60s → *then* sprites → *then*
mechanics**. Assets sat untouched in `assets/` until the loop earned them. The payoff: when the sprites went
in, it was a 30-line presentation swap with zero gameplay risk, because the loop was already stable and
tested. Decorating an unproven loop just makes every change cost triple (companion rule 11).

→ `recipes/00-ship-a-game.md` (the staged journey) · `workflows/playtest.md` (the gate)

## 6. Generate with guaranteed invariants — don't hope

The drifting maze had to stay *solvable* while it reshuffled. "Connected" isn't something you eyeball: it's
an **invariant you guarantee with an algorithm** (a spanning tree → every room reachable) and **verify with
a test** (flood-fill the result across 50 seeds). Procedural generation without a reachability guarantee is
how you ship a dungeon that softlocks a player on stream.

→ `reference/procedural-generation.md` · `reference/viewport-streaming.md`

## 7. Make implicit state explicit before it bites

The first cuts hand-rolled state everywhere — a `gameOver` boolean, `if (prey) chase else wander`, timestamp
maps for invulnerability. It works at small size and turns to spaghetti fast. A typed **state machine** makes
the states and transitions explicit, debuggable, and gives you `onEnter`/`onExit` hooks for free.

→ `snippets/game/state-machine.ts` · `patterns/game/entity-fsm/` · `patterns/game/input-controller/`
(the input side of the same idea: separate "what the player asked for" from "what happens").

## 8. Scope is a decision you make *out loud* — and then update the doc

Projectiles were explicitly **not** in the game's own spec. When they were requested, the move was: **flag
the conflict → let the owner decide → edit the spec** with a dated note. The worst outcome isn't changing
scope; it's a spec that says one thing while the code does another. Flag → decide → document.

→ `out-of-scope.md` · `CLAUDE.md` rule 11

## 9. Owning what you ship includes the license

Offered a slick demo's art mid-build — which turned out to be **a commercial game's copyrighted assets** with
no license. The call: learn the *technique* (its walls were a clean collision-rectangle model), never ship
the *art*. The whole game uses **CC0** assets (Kenney) on purpose. "It works and looks great" is not a license.

## 10. Pin a matched set — don't "install latest"

Three real snags, one lesson: the Colyseus **server** was at 0.17 but the browser **client** only published
0.16 (pin both to the matched 0.16 line); depend on `@colyseus/core`, not the `colyseus` meta-package (it
drags in a git uWebSockets transport); and pnpm 11 needs build scripts approved in `pnpm-workspace.yaml`.
"Latest everything" is how a multiplayer build desyncs on a protocol change six months later.

→ `snippets/game/server-bootstrap.ts` (the `@colyseus/core` note) · `workflows/self-correct.md`

## 11. Living docs, written from the real code, as you go

Each step ended by updating `docs/` from the *actual* code — the architecture diagram, the game-design doc,
a running devlog whose "why" beats are literally the draft lesson copy. Docs written after the fact drift;
docs written from the code as you build it can't (companion rule 6).

→ `docs-templates/` · `recipes/00-ship-a-game.md` (per-stage doc substeps)

---

**The through-line:** every one of these is a way of keeping a fast build *honest* — provable, owned,
and structurally sound — which is the entire promise of vibe engineering over vibe coding.
