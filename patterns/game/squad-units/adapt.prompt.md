# Adapt-it prompt — Squad units + formations

Run this with your assistant to add a player-commanded gang that follows and auto-fights.

---

**Prompt:**

> Add the squad-units pattern from `vibe-companion-games/patterns/game/squad-units/` to my game. I already
> have a player, enemies, the melee phase machine, and (ideally) the projectile system.
> - Put `squad.ts` with my SERVER sim code.
> - Add an `Ally` schema (area, x, y, hp, `phase`, `dir`, `type: "melee" | "ranged"`) synced like my enemies,
>   and a server-only per-ally map `{ slot, attackElapsed, attackReadyAt }`.
> - Add a synced `formation` string to my world state (default "wedge"), and a `formation` message handler
>   that only accepts a value in `FORMATIONS`. Mirror the active formation in my HUD.
> - Each tick, compute every ally's goal in this priority: (1) mid-attack/stagger → advance its phase machine
>   and hold; (2) if `formation === "surround"` and an enemy is near the LEADER, converge on that one enemy
>   using `surroundRingPoint(...)` and fire when in range; (3) else if an enemy is in this ally's engage
>   range, chase + attack it; (4) else hold formation at `leader + formationSlotOffset(formation, slot,
>   allies.size, leader.dir)`. Reuse my existing steering and attack phase machine — melee chases + swings,
>   ranged kites + throws.
> - Bind formation hotkeys on the client (one `send("formation", mode)` per key, edge-triggered, suppressed
>   in menus/chat).
> - Spawn a starting gang near the leader, each snapped to walkable ground.

**What to verify after:**

- Column reads as a file, line as an abreast spread, wedge as a symmetric V — all behind the leader's facing.
- Surround rings a single enemy: melee at distinct angles on a small ring, the thrower at standoff.
- Allies break formation to fight a nearby enemy and reform afterward.
- `send("formation", <not-in-FORMATIONS>)` is ignored (the command set is closed + server-validated).
