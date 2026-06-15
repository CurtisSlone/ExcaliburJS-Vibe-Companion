# Local companion changes

This file records edits the AI made to **companion files** in *this* copy (Case B in
`workflows/self-correct.md`) — when a snippet/pattern/recipe/scaffold was found wrong or outdated and fixed in
place. It exists so companion edits are never silent: the student and the founder can see exactly how this
local copy diverged from upstream, and what should flow back.

> Empty until the first correction. The companion edits this; you read it. Entries follow the format in
> `workflows/report-companion-issue.md`.

<!-- New entries below, newest first. -->

## 2026-06-15 — Harvest #5 from the Warlord build (the army layer: force scaling · player maneuvers · the war-map · army progression)

The squad-tactics layer *above* one smart enemy — the build's Stages 13–26. All additions/extensions (plus one
pre-existing correction); all should flow upstream.

**New patterns**
- `patterns/game/echelon-spawning/` — the **echelon hierarchy** (platoon/company/battalion: **size buys power
  but costs mobility**) and the headline lesson — drive **every** force level off **one `threat` number** that
  counts all player-side combatants, so it scales with the player *and* with extra players for free
  (multiplayer-ready). The evolution of `spawn-director` from a body-quota into a force *structure*. README +
  pure `echelon-spawning.ts` (`ECHELON` config, `unitSize`, `threatLevel`, the four factor-driven counts,
  `advanceSpeed`, `forceMix` example) + `adapt.prompt.md`.
- `patterns/game/gang-maneuvers/` — **player-issued tactical orders over a closed set** (scramble/flank/circle/
  charge): the player-side mirror of the AI commander (validate → timed `{order, until}` → execute), pivoting
  on **one shared focal target**. README + pure `gang-maneuvers.ts` + `adapt.prompt.md`.
- `patterns/game/minimap/` — a **canvas war-map** that reads the **same synced state** and colour-codes units
  by strategic role: the legibility that makes "the AI is reacting to me" readable. README + `minimap.ts`
  (`drawMinimap`, `BAND_COLORS`) + `adapt.prompt.md`.

**New reference**
- `reference/progression-systems.md` — **level the whole ARMY, not a hero XP bar**: veterancy earned in combat
  + a paid (hybrid) promotion + tier bands + tier-gated recruiting, and the size-vs-quality tension it builds
  (every recruit drops your readiness). Leveling was previously absent from the companion.

**New recipe**
- `recipes/command-an-army.md` — chains the squad-tactics layer top to bottom: gang formations → player
  maneuvers → echelon force structure → the commander commits the right echelon → army progression → make it
  legible. Sits above `recipes/add-an-ai-commander.md`.

**Extended existing**
- `reference/enemy-ai-as-geometry.md` — added the **strategic altitude** (economy of force + echelons →
  `echelon-spawning/`) and **prisoners with agency** (surrender as a *closing window*: drift toward a friendly
  band / re-arm on a timer, with a rally-immunity to stop flicker).
- `reference/procedural-generation.md` — added **biome sections**: a size-relative grid that drives terrain
  *and* spawning from one source of truth (grow the world by editing one size constant).
- `patterns/game/projectiles/README.md` — added **aim with a vector, not a cardinal** (diagonal/any-angle
  throws from a unit aim vector).
- `reference/principles-from-the-build.md` — **#20** (one factor drives the force; size buys power but costs
  mobility), **#21** (the player commands the same closed set as the AI; a group order pivots on one shared
  target), **#22** (level the army, not a hero — and make growth cost you), **#23** (a strategic system you
  can't see isn't a feature — make the disposition legible).

**Corrections (stale → current)**
- `ROUTING.md` — a pre-existing illustrative brace-list example under `patterns/game/` (a curly-brace group
  ending in an ellipsis) expanded to a bogus path under `sync-check.py`; reworded so the gate passes clean
  (the named examples all exist).

**Wiring:** ROUTING.md §2 (6 new rows — force scaling, player maneuvers, minimap, leveling, the army recipe);
`manifest.json` `index.patterns` (+3) + `recipes` (+1) + a new routing entry ("Squad-tactics / army layer",
principles #20–#23). `sync-check.py` passes.

## 2026-06-14 — Harvest #4 from the Warlord build (pathfinding · the AI commander · morale/agency)

The AI-orchestration arc + the world/scale lessons. All additions/extensions; all should flow upstream.

**New patterns**
- `patterns/game/pathfinding/` — grid A* as a **clear-line-or-route drop-in** for `chaseStep` (go straight
  when the line's clear; cached A* only when walled off). Fixes units snagging on terrain / the "abandoned
  gang" bug. README + pure `pathfind.ts` (binary-heap A*, octile, no corner-cut, nearest-open fallback) +
  `adapt.prompt.md`.
- `patterns/ai/closed-set-commander/` — the marquee: **read → pick → execute** over a closed action set. A
  procedural picker (difficulty-director generalised) ships first; an **optional Ollama call is layered OVER
  it** — always-legal baseline + async override, Zod-validated against the closed set, **invalid-action rate
  MEASURED**, falls back. Explicitly the **Free-tier honest-ceiling** version; the governed/constrained
  version is named as Premium (out-of-scope; rules 4–5). README + pure `picker.ts` (squared-weight sampling +
  a model-swap sketch) + `adapt.prompt.md`.

**New recipe**
- `recipes/add-an-ai-commander.md` — chains it: closed action set → execution layer (squad-units +
  pathfinding) → procedural picker → wire the loop → (optional) the measured model. Stop after the picker and
  you still have the feature.

**Extended existing**
- `reference/enemy-ai-as-geometry.md` — new section "The commander layer": squads under one order, **maneuvers
  as geometry** (a facing-built basis), the read→pick→execute picker, and **morale-driven agency** (a unit can
  disobey + surrender). Cross-linked to pathfinding.
- `reference/principles-from-the-build.md` — **#17** (a model is an advisor over an always-legal baseline —
  measure, don't trust), **#18** (separate the generative commander from the deterministic unit; give the
  unit agency it can't be ordered out of — morale/surrender → recruit), **#19** (steer until it snags then
  pathfind; know which costs scale — fold scenery into the TileMap, not one actor per object).
- `snippets/ai/ollama-client.ts` — hardened with the three things a game server needs: a **timeout**
  (AbortController), a **`health()`** check (gate the feature / fall back), and **WSL host resolution** (the
  default-gateway IP for an Ollama on the Windows host). Added `OLLAMA_MODEL`; `model` is now optional. Note:
  `local-ai-classify` callers still work (they pass `model`).

**Wiring:** ROUTING.md §2 (pathfinding / AI-commander / morale rows + enriched local-AI row); `manifest.json`
`index.patterns` (2) + `recipes` (1) + one routing entry (AI commander / pathfinding / morale).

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

