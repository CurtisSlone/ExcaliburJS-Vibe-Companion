# Principles from the build

> Harvested from the Driftdelve build — a 2-player browser dungeon crawler stood up end-to-end as the
> companion's worked example, 2026-06-13 — and reinforced by the Warlord build (run 2 of the dogfood loop: a
> solo top-down action-RPG, same stack). These are the load-bearing *engineering* habits that recurred at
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

**The line is drawn per-feature, not per-system** (Warlord sharpened this). Animation, which way a sprite
faces, and the *window* during which an attack "commits" you — all **presentation**, all client-side; you
even **derive, don't sync** (infer facing from input/velocity rather than adding a `facing` field — sync the
*minimum*). But anything that touches the world stays the **server's**: position, speed, the *effect* of
that committed attack. The trap is a feature that feels like presentation but isn't — "I move slower while
swinging" looks like animation, but *speed* is authority, so it rides as a flag on the intent
(`{...input, attacking: true}`) and the server applies it. Same for generated data: the server makes the map
and **collides against the exact string it syncs** — the client renders that one artifact, it never
regenerates "the same" world locally. One source of truth, even for the parts you derive.

→ `patterns/multiplayer/colyseus-room/` · `snippets/game/state-render-mirror.ts` · `patterns/game/html-hud/`
· `patterns/game/animated-sprite/` (presentation: facing/attack) · `patterns/game/world-areas/` +
`snippets/game/tilemap-collision.ts` (the synced map is the collided map)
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

Run 2 (Warlord) shows the discipline isn't "CC0 only" — it's *verify the grant and record it*. Its character
is the **Mana Seed** base: not CC0, but a license that **explicitly grants commercial use**. Same habit:
read the license, confirm it covers shipping, and write it down (a `CREDITS.md` + a per-pack license tracker)
*before* the art goes in — not after.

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

## 12. A placeholder can hide a bug a real asset exposes — and time-based, not frame-based

Warlord ran for *stages* on a flat colored square with movement that "felt fine." The square was a liar: it
hid a **viewport that stepped at the server patch rate** — invisible on a featureless block dead-centre,
glaring the instant a textured sprite on textured ground gave the eye something to measure against (and worse
on a 240Hz monitor: ~12 identical frames, then a leap). Two lessons fall out:

- **Validate with representative assets and representative hardware.** "Feels fine" on a placeholder, at 60Hz,
  is not "is fine." The swap from square → sprite was zero *gameplay* risk (principle 5 holds) but it surfaced
  a latent *presentation* bug that had been there all along.
- **Anything time-varying must be frame-rate independent.** The fix wasn't one thing, it was two: patch state
  faster on the **server** (`setPatchRate(1000/60)`) *and* ease toward it on the **client** with a **time
  constant**, not a fixed per-frame factor — a fixed factor converges in N frames then waits, which just
  re-creates the step at high refresh. Any per-frame `x += (target - x) * 0.3` is a refresh-rate-dependent
  bug waiting for a faster monitor; use `1 - exp(-dt/τ)`.

→ `snippets/game/state-render-mirror.ts` (the smoothing section + the patch-rate note) · `workflows/playtest.md`
(feel is the gate — but play it on real assets)

## 13. Combat reads when it's telegraphs + interruptible windows — and a mood makes an enemy a character

Warlord's combat only became *fun* (not mashy) once attacks were a **phase machine** — `windup → strike →
recover` — where the `windup` is exposed and a hit during it **cancels** the swing. Suddenly the exchange has
a grammar: bait the wind-up, punish the recovery, or trade. The enemy runs the *same* machine with a slower,
**telegraphed** windup you can read — dodge it, or interrupt it by hitting first. "Can I be interrupted?"
stopped being a boolean and became *which phase am I in*. (And it's principle 1 again: the hitbox + the
cancel are *effects*, so they're server-side; the client renders the synced phase.)

The other half: the enemy felt alive only once a **mood** sat over its FSM — a derived re-tuning
(cautious / aggressive / desperate) from `hp`, a `provoked-by-a-hit` timer, and a per-enemy temperament. No
new states, no model — two booleans turned "it chases" into "it sizes you up, gets angry when you hit it, and
runs when it's nearly dead." The decision stayed deterministic and unit-testable; the *character* came from
tuning, not cleverness (principle 4).

→ `patterns/game/melee-combat/` · `reference/enemy-ai-as-geometry.md` (the mood-FSM) · `workflows/playtest.md`

## 14. Menus are DOM overlays + a pause the server honors — and "modal" vs "non-modal" is the design

Screens (title, pause, inventory) are **plain DOM + Tailwind over the canvas** — no React (the html-hud rule),
modelled as a **stack** (top = visible; first open pauses, last close resumes). The pause is *real and
server-owned*: a **modal** screen tells the room to freeze its `step()`, so enemies and every timer stop —
the client requests it, the sim performs it (you don't fork a second "paused" truth on the client). The
distinction that keeps it honest is **modal vs non-modal**: a Diablo-style **chat** overlay is *not* a screen
— it doesn't pause, it only suppresses input *while its field is focused* (and `stopPropagation`s its keys so
typing never leaks to the hotkeys). Two different "ignore input" reasons; don't collapse them.

Two build traps this surfaced: **dynamic Tailwind classes** built by string-concat in `.ts` can fail to ship
(the scanner only sees literal classes — grep the built CSS, or use plain CSS for a framed look); and a tiny
fixed canvas wastes the screen — **`DisplayMode.FitScreen`** at a clean resolution (960×540 → 2× on 1080p)
fills the window crisply while the DOM overlays ride the canvas wrapper.

→ `patterns/game/screen-stack/` · `patterns/game/html-hud/` · `reference/ui-ux-principles.md`

## 15. One system, many factions — tag the effect, don't fork the code

Warlord has a hero, an allied gang, and enemies, all of whom punch and throw. The temptation is three combat
systems; the win was **one**. Melee is a single phase machine (#13) every attacker shares with different
durations. Ranged is a single **projectile** entity with a `side` tag (`"good"` hits enemies; `"bad"` hits the
player + allies) — adding a new ranged unit is choosing a *side* and a *kind* (a cosmetic sprite/tint), not
writing new collision. And a **throw is just a committed swing**: it rides the *same* windup→strike→recover
machine and spawns the projectile on the strike edge, so the wind-up animation and its interruptibility come
free. When you catch yourself about to write `enemyProjectileStep` next to `playerProjectileStep`, stop —
the difference is almost always one tag, and an allied unit is just a combat entity *on your side*.

→ `patterns/game/projectiles/` · `patterns/game/squad-units/` · `patterns/game/melee-combat/`

## 16. Spawn off-screen, in groups — and the player's commands are a closed set too

Two cheap-feeling failure modes the Warlord build had to fix. First, enemies **popping into view**: the spawn
director only drops them **outside the camera rect + a margin**, so threats *arrive* (you watch them walk in)
instead of materializing on you — and a **hard population cap** keeps it readable and the sim bounded. Second,
**scattered singles**: spawning a **cohesive group** (a gang of 3–4 clustered at one off-screen point, with a
composition — one ranged, the rest melee) reads as an *arriving threat*, not random litter, and is the natural
seam for coordinating them later. This is the WHEN/WHERE/HOW-MANY that pairs with the difficulty director's
WHAT (#4) — both plain deterministic code.

The same closed-set discipline you'd apply to a server AI director applies to **the player's own commands**.
Formation hotkeys send one of a **fixed, validated set** (`FORMATIONS.includes(mode)` on the server, off-list
ignored), stored on synced state the HUD mirrors. Whether the chooser is a model, a weighted rule, or a
keyboard, *the set of legal actions is fixed and the server validates it* — that's what keeps behaviour a
tuning problem instead of a redesign (the games echo of *generative action over generative text*).

→ `patterns/game/spawn-director/` · `patterns/game/squad-units/` · `patterns/game/difficulty-director/`

---

**The through-line:** every one of these is a way of keeping a fast build *honest* — provable, owned,
and structurally sound — which is the entire promise of vibe engineering over vibe coding.
