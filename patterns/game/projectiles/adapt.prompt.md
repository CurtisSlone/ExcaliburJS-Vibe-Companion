# Adapt-it prompt — Projectiles (one system, side-tagged)

Run this with your assistant to add ranged attacks shared by the player, allies, and enemies.

---

**Prompt:**

> Add the projectiles pattern from `vibe-companion-games/patterns/game/projectiles/` to my game. I already
> have the melee phase machine and an authoritative room.
> - Put `projectiles.ts` with my SERVER sim code.
> - Add a synced `Projectile` schema (`area, x, y, dir, kind`) in a state map, and a SERVER-ONLY map of
>   `ProjMeta` (`vx, vy, side, dmg, dieAt`) keyed by the same id. Sync only what the client draws.
> - Spawning is a COMMITTED SWING, not a new action: on a `shoot` intent, gate a cooldown, set
>   `phase = "windup"` (the same phase machine as melee), and on the windup→strike edge spawn the projectile
>   at the muzzle instead of applying the melee hitbox. Getting hit during the windup cancels it.
> - Each tick, step every projectile: move by `vx/vy*dt`, remove on `now >= dieAt` / wall / out-of-bounds,
>   and on a hit branch on `side` — `"good"` damages enemies, `"bad"` damages the player + allies (reuse my
>   existing damage functions). Remove the projectile on hit.
> - Give ranged allies and enemies the same spawn from their AI (kite to a standoff, then fire). Only `side`
>   and `kind` differ between factions.
> - Client: render an actor per projectile id (mirror pattern), pick the sprite/tint from `kind`, spin it,
>   hide it outside my area.

**What to verify after:**

- A `"good"` shot hits enemies and passes through you/allies; a `"bad"` shot hits you/allies and ignores enemies.
- A missed shot expires at its lifetime (count returns to zero).
- Getting hit during the throw wind-up cancels it (no projectile spawns).
- Damage/side/speed are never sent to the client (server-authoritative).
