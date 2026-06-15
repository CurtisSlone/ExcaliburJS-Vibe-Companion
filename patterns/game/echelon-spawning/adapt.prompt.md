# Adapt-it prompt — Echelon hierarchy

Run this with your assistant when your spawner just dumps a swarm and you want a force with structure.

---

**Prompt:**

> Graft the echelon-spawning pattern from `vibe-companion-games/patterns/game/echelon-spawning/` into my game.
> - Put `echelon-spawning.ts` with my SERVER sim code (it's pure — no engine imports; the room owns spawning).
> - Add an `echelon` field (`"platoon" | "company" | "battalion"`) to my enemy/squad schema and set it at
>   spawn. Size each gang with `unitSize(kind, strength, rng)` off my measure of player strength (army size /
>   level), so platoons stay small and battalions are large.
> - Compute ONE `threat` each spawn tick with `threatLevel(fighters, tier)`, where `fighters` counts **all**
>   player-side combatants on the field (players + allies) — so it scales for free when multiplayer lands.
> - Drive all counts off that number: keep roaming platoons topped up to `roamingWanted(threat)` and hunters
>   to `interceptorsWanted(threat)`; gate the company "hammer" on `commitsCompanyHammer(threat)` and the
>   battalion on `deploysBattalion(threat)`, each behind a cooldown so they're commitments, not a habit.
> - Each enemy tick, apply the mobility tradeoff: move at `advanceSpeed(baseSpeed, kind)` ONLY while the unit
>   is advancing (not yet engaged); once it's in contact, use my normal combat speed.
> - Placement: roaming platoons patrol the interior (off-screen points from `../spawn-director/`), companies
>   hold the edges, battalions muster at a fixed home base ("the keep") and crawl in.

**What to verify after:**

- `forceMix(10)` → 2 roaming, 1 interceptor, no hammer, no battalion; `forceMix(22)` → 3 roaming, 3
  interceptors, hammer + battalion. The curve only grows with `threat`.
- A platoon advances at full speed, a company at ~0.45×, a battalion at ~0.3× — but all at full combat speed
  once engaged.
- Adding a second player (or a bigger gang) raises `threat` and fields more force, with no code change.
