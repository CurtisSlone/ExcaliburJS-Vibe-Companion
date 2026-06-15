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

## 17. A model is an advisor over an always-legal baseline — measure it, don't trust it

Warlord's AI commander picks a squad's maneuver. The temptation is to await the model and use what it says.
The honest shape is the opposite: the **procedural picker runs first, synchronously, and sets a legal action
instantly**; the model runs **async, one decision in flight**, and **overrides only when it returns a valid,
on-list choice** (JSON constrained to a closed set, Zod-validated). Off-list / unparseable / timeout → the
baseline already stands. So the game never stalls on the model and never emits an illegal action — *"fall
back to procedural" is structural, not a special case.* And every model reply is **counted**: the
invalid-action rate (`invalid/calls`) is surfaced, not hidden. With a small, clearly-prompted closed set it's
often low; it climbs with a bigger/parameterised action space or a weaker model. That measured number — in
your own repo — is the honest reason to reach for the Premium fix (constrained decoding), and the reason the
action set is **closed from day one**: the model swap is a one-function change, not a redesign.

→ `patterns/ai/closed-set-commander/` · `patterns/ai/local-ai-classify/` · `recipes/add-an-ai-commander.md`

## 18. Separate the generative commander from the deterministic unit — give the unit agency it can't be ordered out of

The AI commander issues maneuvers; the soldiers are plain deterministic code. Keeping those two layers
*separate* is what made the world feel alive: each soldier carries a **morale** value (a pure function of its
squad's losses, its own wounds, the odds), and when morale breaks it **surrenders — disobeying the
maneuver.** The commander can call a `charge`; a broken soldier won't go. No AI in the soldier at all — the
agency is deterministic and unit-testable, and it's the *opposite* of the model picker, which is exactly the
point. (The payoff loop falls out of it: a surrendered unit is out of the fight and **recruitable** — break
their morale, then take them.) When a "smart" system and its "dumb" units share one blob of logic, neither
reads; split them, and emergent behaviour (a squad fracturing, some fighting on while others yield) is free.

→ `patterns/ai/closed-set-commander/` · `patterns/game/squad-units/` · `reference/enemy-ai-as-geometry.md`

## 19. Steering until it snags, then pathfinding — and watch what *scale* costs

Chase-by-geometry (`chaseStep`) is the right default right up until units **get stuck on terrain** and you
quietly abandon half your gang behind a wall. That's the signal to graduate to A* — but kept cheap: a unit
goes **straight when the line is clear** and only computes a **cached** path when it's genuinely walled off
(principle: pay for the algorithm only in the case that needs it). Scaling the *world* taught the second
half: a 16× overworld was fine on the sim side, but **1,000 tree _Actors_ would not have been** — fold static
scenery into the **TileMap** (it culls off-screen tiles) instead of one actor per object, and size the A*
node budget to the map (a path that exceeds it bails to a straight line). The lesson both ways: a fast build
stays honest only if you know which costs scale — and move them off the per-object, per-frame path.

→ `patterns/game/pathfinding/` · `patterns/game/world-areas/` · `reference/enemy-ai-as-geometry.md`

## 20. Drive the whole force off ONE factor — and let size buy power but cost mobility

Difficulty wanted to be a pile of constants — a garrison cap, a roam cap, a hunt cap, a force ratio, a per-gang
floor — and the player got *crushed* because they all stacked. The fix was to derive **every** force level from
a single `threat` number: `threat = fighters-on-the-field + (tier−1)·2`, where *fighters* counts **all**
player-side combatants (you **and** your gang). Patrol density, how many hunters get committed, when a heavy
unit deploys — each is one small clamped function of that one number. Two payoffs fall out: it scales with the
player *and*, because it counts every combatant, it scales with **extra players for free** when multiplayer
lands — no new code. The second half is **structure over swarm**: field *echelons* (platoon/company/battalion)
where bigger means stronger but **slower**, and pay the mobility tax **only while advancing** (a company you
*see* coming; a platoon that actually chases). The threat near you stays small and bite-sized; the mass is
static until you choose to engage it. Tune the whole curve by editing four functions, not chasing six caps.

→ `patterns/game/echelon-spawning/` · `patterns/game/spawn-director/` · `reference/progression-systems.md`

## 21. The player commands the same closed set the AI does — and a group order pivots on ONE shared target

The player's maneuvers (`scramble`/`flank`/`circle`/`charge`) aren't a separate system from the AI commander —
they're the *same* one: a closed list, a server-validated order name, a timed `{order, until}`, one execution
layer. Build the action set closed and the keyboard becomes just another chooser over it (principle #16,
grown up). The lesson the build actually *paid* for is the second clause: a group maneuver has to pivot on **one
shared focal target**. The first cut had each soldier flank/circle its *own* nearest enemy — and they never
coordinated; a "circle" clumped on whichever side each happened to face. Compute one focus (the hero's nearest)
per tick and pass it to every unit's target function, and the gang acts as a body. The geometry was always
right; the missing piece was that they were all solving for the *same* point. (Then watch one ordering bug:
let a soldier strike *en route* to its flank and it melee-locks on the near side — make it reach the wing
*first*.)

→ `patterns/game/gang-maneuvers/` · `patterns/ai/closed-set-commander/` · `patterns/game/squad-units/`

## 22. Level the ARMY, not a hero — and make growth cost you

For a game about commanding an army, a personal XP bar says the wrong thing. Make a **level the state of your
whole force**: soldiers earn veterancy in battle, you *pay* to promote them (combat earns it, gold confirms
it), and the warband advances a tier only when **every** soldier is trained to the cap — which then unlocks
new gear/unit-types and raises the cap. The magic is the **tension it creates by construction**: a fresh
recruit joins under-leveled, so *every recruit drops your readiness* — a bigger army is *slower* to level. You
are always choosing between a bigger force now and a better one sooner (size vs. quality, both costing gold),
and that choice *is* the loop. One UI trap: show the bar as the army's **average** progress through the tier,
not the count of fully-capped units, or it reads stuck at 0% until someone caps and then lurches — the progress
you show has to move when the player acts.

→ `reference/progression-systems.md` · `patterns/game/squad-units/` · principle #20

## 23. A strategic system you can't SEE isn't a feature — make the disposition legible

The economy-of-force Warlord existed in the server for a while before it *felt* real — because the player
couldn't see it. The mechanic only landed once two cheap views shipped: a **minimap** that colour-codes every
unit by its strategic role (you watch the orange hunting party converge before it arrives) and a **HUD line**
naming the commander's current plan and your active order. The rule: a system that reasons off-screen reads as
*nothing* until you render its state. And the corollary that keeps it honest — the minimap renders the **same
synced state** the game already owns; it's a second *view*, never a second *truth*. Spend the small UI budget
to make the AI's intent visible, or all the clever read→pick→execute underneath is invisible to the one person
it's for.

→ `patterns/game/minimap/` · `patterns/game/html-hud/` · `patterns/ai/closed-set-commander/`

---

**The through-line:** every one of these is a way of keeping a fast build *honest* — provable, owned,
and structurally sound — which is the entire promise of vibe engineering over vibe coding.
