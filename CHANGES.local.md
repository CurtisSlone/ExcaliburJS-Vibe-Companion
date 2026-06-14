# Local companion changes

This file records edits the AI made to **companion files** in *this* copy (Case B in
`workflows/self-correct.md`) — when a snippet/pattern/recipe/scaffold was found wrong or outdated and fixed in
place. It exists so companion edits are never silent: the student and the founder can see exactly how this
local copy diverged from upstream, and what should flow back.

> Empty until the first correction. The companion edits this; you read it. Entries follow the format in
> `workflows/report-companion-issue.md`.

<!-- New entries below, newest first. -->

## 2026-06-13 — Harvest #3 from the Warlord build (squad units · projectiles · spawn director)

The ranged + group-combat stages. All additions; all should flow upstream.

**New patterns**
- `patterns/game/squad-units/` — allies that follow + auto-fight (reusing the shared phase machine +
  projectiles, NOT a parallel AI) and **player-commanded formations** (column/wedge/line/surround, oriented
  to facing; surround rings a shared target). Formation switching is a **closed, server-validated command
  set**. README + pure `squad.ts` (`formationSlotOffset`/`surroundRingPoint` + a per-tick goal sketch) +
  `adapt.prompt.md`.
- `patterns/game/projectiles/` — one server-owned projectile system with a **`side` tag** (good hits enemies,
  bad hits player/allies) so friend/foe is one branch, not forked code; a **throw is a committed swing** that
  reuses the melee phase machine. Synced state vs server-only meta split. README + pure `projectiles.ts`
  (`makeProjMeta`/`projHits` + step & spawn sketch) + `adapt.prompt.md`.
- `patterns/game/spawn-director/` — keep the world populated **off-screen**, under a **hard cap**, in
  **cohesive groups** (gangs of 3–4). The WHEN/WHERE/HOW-MANY that pairs with `difficulty-director`'s WHAT.
  README + pure `spawn-director.ts` (`isOffscreen`/`rollGroupSize`/`GROUP_OFFSETS` + cadence/cap/group sketch)
  + `adapt.prompt.md`.

**Extended existing**
- `reference/principles-from-the-build.md` — **#15** (one system, many factions: tag the effect/`side`, reuse
  the phase machine for throws, an ally is just a combat entity on your side) and **#16** (spawn off-screen in
  capped, cohesive groups; the player's own commands are a closed, validated set too).

**Wiring:** ROUTING.md §2 (three new task rows: allies/formations, projectiles, spawning); `manifest.json`
`index.patterns` (three entries) + one routing entry (allies/squad/formations/projectiles/spawning).

**Noted but not built:** Warlord's recruit/convert (a `yielding` non-lethal state → convert a broken enemy
into an ally) is planned in the game's `docs/recruit-plan.md`; harvest it when it ships (it's the squad-units
pattern's natural next beat — a converted enemy is just an `Ally` of the same type).

## 2026-06-13 — Harvest #2 from the Warlord build (combat · enemy moods · menus/screens)

Additions from the next run-2 stages. All should flow upstream.

**New patterns**
- `patterns/game/melee-combat/` — attacks as a server-side `windup → strike → recover` phase machine
  (interruptible windup → stagger; player + enemies share it). README + pure `melee-combat.ts`
  (`phaseAt`/`meleeHitbox`/`hitboxHits`) + `adapt.prompt.md`.
- `patterns/game/screen-stack/` — title/pause/menu screens as a stack; **modal screens pause the server**,
  **chat is a non-modal overlay** that only suppresses input while focused. README + `screen-stack.ts`
  (`ScreenStack`) + `adapt.prompt.md`.

**Extended existing**
- `reference/enemy-ai-as-geometry.md` — new section "When it earns an FSM — moods over geometry": the
  `roam/stalk/lunge/attack/retreat` FSM, `fleeStep`/`orbitStep` steering, and the cautious/aggressive/
  desperate **mood** layer (provoke-on-hit, desperate-at-low-hp, bold temperament). Cross-linked to melee-combat.
- `reference/principles-from-the-build.md` — **#13** (combat reads via telegraphs + interruptible windows;
  a mood makes an enemy a character) and **#14** (menus = DOM overlays + a server-honored pause; modal vs
  non-modal; the Tailwind dynamic-class + FitScreen build traps).

**Wiring:** ROUTING.md §2 rows (melee combat / enemy AI / menus); `recipes/00-ship-a-game.md` Stage 3
(combat in the core loop) + Stage 8 (menus); `manifest.json` `index.patterns` + two routing entries.

## 2026-06-13 — Harvest from the Warlord build (run 2 of the dogfood loop)

Mostly **additions** (the dogfood loop's intended growth), plus two small **corrections** of now-stale notes.
All should flow upstream.

**New templates**
- `patterns/game/world-areas/` — overworld + sub-worlds: areas linked by portals, the armed anti-bounce
  guard, pure+tested `stepPortals`/`portalHit`. (README + `world-areas.ts` + `adapt.prompt.md`.)
- `snippets/game/tilemap-collision.ts` (+ `.prompt.md`) — per-tile collision + axis-separated slide vs a
  tile grid (distinct from the entity-vs-entity `aabb-collision`).
- `snippets/game/tiled-area-renderer.ts` (+ `.prompt.md`) — render an area's `TileMap` from a synced terrain
  string, deterministic per-cell picks.

**Extended existing**
- `snippets/game/state-render-mirror.ts` — added `easeFactor` / `smoothFollow` / `clampedCameraPos` and the
  240Hz lesson: the LOCAL player + camera need time-based interpolation + `setPatchRate(1000/60)`, or the
  world scrolls in steps on a high-refresh display. (Prompt updated; the "snap, no interpolation" note now
  distinguishes presentation-smoothing from out-of-scope prediction.)
- `patterns/game/animated-sprite/` — one-shot actions (per-frame timing + `Freeze` + `playAttack`),
  `facingFromInput` for the local player (vs `facingFromVelocity` for remote), and the
  commit-without-breaking-authority note (a modifier flag on the intent; the server owns the effect).
- `patterns/multiplayer/colyseus-room/README.md` — "intents can carry modifiers" section (e.g. `attacking`
  → the server damps speed).
- `reference/procedural-generation.md` — second worked instance: a value-noise overworld with carve +
  across-seeds reachability, and the "one source of truth = sync the map as a string" idea.

**Corrections (stale → current)**
- `recipes/00-ship-a-game.md` Stage 6 and `ROUTING.md` §2 footer + `manifest.json` routing note said the
  Colyseus/game patterns were "being built." They've landed — updated to point at the real patterns.

**Wiring:** new Tasks rows in `ROUTING.md` §2, Stage 4/6 pointers in `recipes/00-ship-a-game.md`, and
`manifest.json` `index.patterns` / `index.snippets` / `routing` entries.

