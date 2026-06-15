# Adapt-it prompt — Gang maneuvers

Run this with your assistant when you want the player to command tactical **maneuvers** (not just
formations) — timed orders fired mid-fight that override the gang's formation, then expire.

---

**Prompt:**

> Add the gang-maneuvers pattern from `vibe-companion-games/patterns/game/gang-maneuvers/` to my game. I
> already have a player-led gang with formations (`../squad-units/`) and pathfinding (`../pathfinding/`).
> - Put `gang-maneuvers.ts` with my SERVER sim code (it's pure, engine-agnostic, no engine imports).
> - Add a `maneuver` message handler. Validate the incoming order with `validateManeuver(raw)` against the
>   CLOSED `GANG_MANEUVERS` set — ignore anything off-list (the player's commands are a closed action set,
>   same discipline as the AI commander in `../../ai/closed-set-commander/`).
> - On a valid order, store a timed `{ order, until: Date.now() + MANEUVER_MS }` in server-only state. Each
>   tick, clear it once `now >= until` (back to the normal formation).
> - Sync the ACTIVE order as a string on world state so the HUD can show which maneuver is running (empty
>   when none).
> - Each tick, compute ONE shared focal target — the HERO's nearest enemy — and pass the SAME `focus` into
>   every soldier's target function (`scrambleTarget` / `flankTarget` / `circleTarget` / `chargeTarget`).
>   Branch each soldier's goal into the active maneuver; when there's no active order OR no valid focus
>   (the target fn returned null — e.g. `scramble` aside, no enemy near), fall back to the soldier's normal
>   follow/auto-fight goal. Path the move with my existing steering (`../pathfinding/`); each soldier keeps
>   its own attack reflex.
> - Bind maneuver hotkeys on the client (one `send("maneuver", name)` per key, edge-triggered, suppressed
>   in menus/chat).
> - The crucial bit: the shared focus is computed ONCE per tick, not per soldier. If each soldier picked its
>   own nearest enemy, `circle`/`flank` would never coordinate (they'd clump or split). Keep it shared.

**What to verify after:**

- `send("maneuver", "circle")` near an enemy rings the WHOLE gang around the SAME enemy; it reforms when the
  order expires.
- `flank` splits into two wings staged off the hero→focus axis and closes from both sides (soldiers reach
  their wing before engaging — they don't melee-lock on the near side).
- `scramble` is an even outward scatter (golden angle) with no focus needed, and re-forms after.
- `send("maneuver", <not-in-GANG_MANEUVERS>)` is ignored (the order set is closed + server-validated).
