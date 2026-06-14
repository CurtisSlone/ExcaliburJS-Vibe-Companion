# Pattern — Squad units: allies that follow + auto-fight, and player-commanded formations

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13. Fills a gap: the
> companion had a player, enemies, and combat, but nothing about **units on your side** or **commanding a group**.

You command a **gang** that follows you and fights on its own, and you reshape it live with formation hotkeys
(`column / wedge / line / surround`). The whole thing is built from pieces you already have — that's the point.

## The idea that matters most

> **An ally is not a new kind of thing — it's a combat entity on your side.** It reuses the **same** phase
> machine (`../melee-combat/`) and the **same** projectile system (`../projectiles/`) as the player and the
> enemies; only two things are new: a per-ally **formation slot** and **where that slot sits**. Resist the
> urge to write a parallel "ally AI." Give the ally a goal each tick — *engage if there's an enemy in range,
> otherwise hold your slot* — and let the shared combat code do the rest. (This is why enemies, allies, and
> the hero all stay legible: one grammar, three factions.)

## Formations are geometry, oriented to your facing

The four shapes are a few lines of vector math (`squad.ts`), built from the leader's **facing** so "behind"
and "flank" track where you're heading:

- **column** — single file behind you.
- **wedge** — a V with you at the tip, soldiers trailing on both flanks.
- **line** — abreast at your flanks.
- **surround** — the squad converges on **your nearest enemy** and takes **evenly-spaced ring slots** around
  it (`surroundRingPoint`), melee close, ranged at standoff. This is the one formation that changes *who they
  fight* (one shared target) instead of just *where they stand*.

## The closed-set rule applies to the PLAYER too

Formation switching is a **closed command set**: the client sends `send("formation", mode)`, the server
validates `FORMATIONS.includes(mode)` and stores it on synced state. An off-list value is ignored. Same
discipline you'd use for a server-side AI director (`../difficulty-director/`) — *the set of legal actions is
fixed and validated*, whether the chooser is a model, a rule, or the player's keyboard.

## Files

- `squad.ts` — pure: `formationSlotOffset(mode, slot, count, facing)` and `surroundRingPoint(target, slot,
  count, radius)`, plus a **sketch** of the per-tick ally goal (priority order) at the bottom.
- `adapt.prompt.md` — graft it onto your room + client.

## What you still need to wire

- **An `Ally` schema** (area, x, y, hp, `phase`, `dir`, `type: "melee" | "ranged"`) synced like your enemies,
  and a server-only per-ally state (`{ slot, attackElapsed, attackReadyAt }`).
- **A `formation` field on your world state** (synced string) + a `formation` message handler that validates
  against `FORMATIONS`. Mirror it in the HUD so the player sees the active mode.
- **The ally goal each tick** — follow the sketch in `squad.ts`: stagger → surround → engage-nearest → hold
  slot. Reuse your existing `chaseStep`/`fleeStep` steering and your attack phase machine; a ranged ally
  kites + throws (see `../projectiles/`), a melee ally chases + swings.
- **Spawn the gang** near the leader (snap each to walkable ground). Recruited/converted enemies become
  allies by deleting the enemy and creating an `Ally` of the same `type` — no new entity (a natural next step).

## Verify (you can do all of this with a scripted client — no browser)

- Switch formations and read the ally offsets relative to the leader: column = a file, line = a spread,
  wedge = a symmetric V, all on the *behind* side of the leader's facing.
- Surround a single enemy: the melee allies sit at distinct angles on a small ring; the thrower holds at the
  larger ring and looses from there.
- Allies break formation to fight a nearby enemy, then reform when it's dead.
- Formation is server-owned: an off-list `send("formation", "garbage")` is ignored.

## Related

- `patterns/game/melee-combat/` — the phase machine the allies share with the player and enemies.
- `patterns/game/projectiles/` — the ranged ally's thrown axe is the same side-tagged projectile.
- `reference/enemy-ai-as-geometry.md` — the steering (`chaseStep`/`fleeStep`/`orbitStep`) the goal reuses.
- `patterns/game/difficulty-director/` — the closed-set discipline, applied to a server chooser instead of
  the player's keys.
- `reference/principles-from-the-build.md` — "one system, many factions" and "player commands are a closed
  set too."
