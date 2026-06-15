# Recipe — Command an army (the squad-tactics layer, top to bottom)

A playbook for the layer *above* one smart enemy: a game where you **command a gang** and a thinking
adversary **commands a force back**, scaling with you. It chains the squad, spawning, order, progression, and
legibility patterns into one arc — the squad-tactics half of a game like the Warlord build.

> **Example used here:** you lead a warband; an AI Warlord fields platoons/companies/battalions against you,
> reads your formation, and pressures you harder as you grow. Swap in your own factions and action sets.
>
> Do the steps in order — each ships on its own, and every layer is the *same* discipline: **the server owns
> truth; commands (yours and the AI's) are a closed set; difficulty is a tuning problem, not a magic ramp.**

## Before you start

- An authoritative room (`patterns/multiplayer/colyseus-room/`), a world (`patterns/game/world-areas/`), and
  units that move + fight (`patterns/game/squad-units/`, `patterns/game/melee-combat/`,
  `patterns/game/projectiles/`).
- You've at least sketched the **AI commander** (`recipes/add-an-ai-commander.md`) — this recipe is the army
  it commands. If you haven't, do that recipe's Steps 1–4 first; they're the execution + picker this builds on.

## Step 1 — Your gang holds formations, and charges on a SIGNAL

Allies that follow you in a formation and auto-fight — but **hold the line until you signal**, so the gang
doesn't dissolve chasing every stray foe. The signal is the player acting (attack / run / a foe gets too
close); archers loose from formation and never chase.

- **Pattern:** `patterns/game/squad-units/` (formations + slot geometry) + `patterns/game/pathfinding/`.
- **Verify:** stand near a foe and do nothing → the gang holds; attack or run → the melee line charges in,
  archers stay back and throw.

## Step 2 — Player maneuvers: tactical orders over a closed set

Give the player one-key **maneuvers** (`scramble / flank / circle / charge`, plus `retreat`) that override the
formation for a few seconds. This is the **player-side mirror of the AI commander** — the same
read→pick-from-a-closed-set→execute machinery, with the keyboard as the chooser.

- **Pattern:** `patterns/game/gang-maneuvers/`.
- **Key lesson:** coordinate a maneuver on **one shared focal target** (the hero's nearest enemy), not each
  soldier's own — or they never act together (a "circle" clumps on one side).
- **Verify:** `circle` near a foe → a rotating ring around the SAME enemy; `flank` → two wings close from both
  sides; an off-list order is ignored (the set is server-validated).

## Step 3 — The enemy fields a FORCE STRUCTURE, scaled by one factor

Replace the flat goon-pool with **echelons**: small fast platoons, medium slow companies, a crawling
battalion — *size buys power but costs mobility*. Drive how many of each the world fields off **one `threat`
number** that counts every player-side combatant (so it scales with you *and* with extra players for free).

- **Pattern:** `patterns/game/echelon-spawning/` (grows out of `patterns/game/spawn-director/`).
- **Verify:** `forceMix(lowThreat)` → a couple roaming platoons, one interceptor; `forceMix(highThreat)` →
  more patrols, more hunters, plus a company hammer and a battalion. A company advances slowly; a platoon
  chases at full speed.

## Step 4 — The commander commits the RIGHT echelon (and fights it in character)

Tie the force structure back to the picker (`recipes/add-an-ai-commander.md`): the commander commits
interceptor platoons normally, a company **hammer** when you're established, a battalion when you dominate —
and reads each unit's echelon as *temperament* (a platoon harasses → charge/flank; a company grinds →
turtle/hold).

- **Pattern:** `patterns/ai/closed-set-commander/` (add `echelon` to the read; bias the weights by it).
- **Verify:** when engaged, a platoon picks aggressive maneuvers more often than a company; a company holds.

## Step 5 — Progression: level the whole ARMY

Make growth a project: soldiers earn veterancy in battle, you pay to promote them, and the warband advances a
tier only when the whole force is trained — unlocking gear/unit-types and raising the cap. Every recruit drops
your readiness, so size pulls against quality.

- **Reference:** `reference/progression-systems.md`. Mirror the same *scale-off-a-factor* idea as Step 3.
- **Verify:** kills bank veterancy; promoting costs gold; the army-average bar climbs smoothly and only a
  fully-capped, big-enough force advances a tier.

## Step 6 — Make it LEGIBLE (or none of it lands)

A strategic system the player can't *see* isn't a feature. Surface the commander's intent and disposition.

- **Pattern:** `patterns/game/minimap/` (units colour-coded by role/band) + `patterns/game/html-hud/` (the
  commander's current plan + your active maneuver as text).
- **Verify:** you can watch a hunting party converge on the minimap before it arrives; the HUD names what the
  Warlord is doing and what order you fired.

## Where it ends

You have a two-sided command game: you maneuver a gang you're training up, and a commander fields a structured
force that scales with you, reads your shape, and commits the right echelon — all legible on the map. It's a
**tuning problem** now: the whole pressure curve and progression are a handful of small factor-functions you
balance against the playtest (`workflows/playtest.md`), not new systems.

## Related

- `recipes/add-an-ai-commander.md` — the brain this army serves; do its Steps 1–4 first.
- `reference/enemy-ai-as-geometry.md` — the commander layer + the two altitudes (tactical maneuver / strategic
  force).
- `reference/principles-from-the-build.md` — #16 (closed-set commands), #18 (commander vs unit), #20–#23
  (this arc).
