# Adapt-it prompt — Melee combat (phase machine)

Run this with your assistant to add interruptible melee attacks (for the player and enemies).

---

**Prompt:**

> Add the melee-combat pattern from `vibe-companion-games/patterns/game/melee-combat/` to my game.
> - Put `melee-combat.ts` with my SERVER sim code.
> - Add `phase` (+ `dir`) to my player schema (synced), and a server-only `elapsed` timer per attacker.
> - Handle an `attack` intent: only when `phase === "idle"`, set `phase = "windup"`, `elapsed = 0`,
>   `dir = facing`. Each tick advance `elapsed`, recompute `phaseAt(elapsed, WINDUP, STRIKE, RECOVER)`, and
>   on the windup→strike edge apply `meleeHitbox(...)` damage ONCE; flip to `idle` when the swing ends.
> - Interruptible windup: when an entity takes a hit while its `phase === "windup"`, set it to `stagger`
>   (its swing is cancelled). During strike/recover it stays committed. Add i-frames so one strike can't
>   multi-hit.
> - While any attack phase is active, slow movement by sending a flag on the move intent and scaling the
>   speed on the SERVER (don't fake it on the client).
> - Client: request the swing (`send("attack", {dir})`) and drive the animation from the synced `phase`
>   (line the frame durations up with the phase durations).
> - Give enemies the SAME machine with slower, telegraphed durations + their own hitbox.
> - Unit-test the pure helpers: phase boundaries, hitbox direction, hitbox overlap.

**What to verify after:**

- A swing only deals damage during `strike` (windup/recover whiff at the edge of reach).
- Getting hit during your windup cancels the swing; during strike it still lands.
- The enemy telegraph is readable — you can dodge or interrupt it.
- Nothing about the attack is client-authoritative (no extended hitbox, no skipped recover from a hacked client).
