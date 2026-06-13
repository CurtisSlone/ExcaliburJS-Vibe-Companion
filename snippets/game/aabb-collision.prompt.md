# Adapt-it prompt — AABB collision (axis-separated, server-side)

Run this with your assistant to graft `aabb-collision.ts` into your game cleanly instead of pasting it blind.

---

**Prompt:**

> Add the AABB collision from `vibe-companion/snippets/game/aabb-collision.ts` to my game.
> - Put it at `server/src/sim/collision.ts` (next to my pure movement sim — it belongs on the SERVER,
>   which owns positions). It must stay pure: no Colyseus imports, no I/O.
> - Wire `slideMove` into my room's tick, AFTER `stepPosition`: compute the player's desired position from
>   input, then `slideMove(here, desired, solids)` where `solids` is a fresh array of every blocking box
>   this tick (monsters, walls, whatever can't be walked through — but NOT pickups, which use plain
>   `aabbOverlap` for collection). Write the resolved position back into synced state.
> - Use `aabbOverlap` for all my non-blocking hit checks too: pickups collected, damage taken, projectile
>   hits. Keep the boxes center-origin to match my Actor positions.
> - Use my real hitbox sizes. Tip from the build: a damage hitbox slightly LARGER than the physical solid
>   box means a bump hurts a frame before it stops you, which feels fair. Don't reuse one size for both.
> - Add `server/src/sim/collision.test.ts` covering: overlap when centers coincide, miss when apart,
>   edge-touching = miss, X blocked but Y slides, escape-when-already-overlapping, and no-tunneling at
>   realistic small steps. Run `pnpm test` and make them pass.

**What to verify after:**

- `collision.ts` has no `@colyseus/*` import and no `Date.now()`/`Math.random()` — it's pure geometry.
- In-game: walk diagonally into a wall — you SLIDE along it, you don't stick. (If you stick, you're
  blocking both axes together instead of one at a time.)
- Get shoved into a solid (e.g. a monster walks onto you) — you can walk back out, not freeze inside it.
  (That's the `blockers` filter ignoring already-overlapping solids.)
- Collision runs on the SERVER. Grep the client for any overlap/wall check that decides game state — there
  should be none; the client only renders the resolved positions.
- Steps stay small: collision is called from a fixed-rate `setSimulationInterval`, not from a variable
  client frame. If you batch a big move, re-read the tunneling caveat at the bottom of the snippet.

## Related

- `../../patterns/game/core-loop/` — `slideMove` is composed right after `stepPosition` each tick.
- `state-machine.ts` / `../../patterns/game/entity-fsm/` — the same purity rule for enemy behavior.
- `../../workflows/verify-server-logic.md` — drive the room headlessly and assert "walked into a wall →
  never overlaps it."
