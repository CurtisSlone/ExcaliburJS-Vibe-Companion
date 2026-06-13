# Adapt-it prompt — Authoritative Colyseus room

---

**Prompt:**

> Using `vibe-companion/patterns/multiplayer/colyseus-room/game-room.ts` as the template, generate the
> authoritative room for my game.
> - Replace `Entity` with MY game's synced entities (list them: `<e.g. enemies, pickups, projectiles>`),
>   one `@type` sub-schema each, with only the fields the CLIENT must render. Tell me before adding any
>   field — every synced field costs bandwidth.
> - Keep the four parts intact: the `GameState` schema, `onMessage("intent")` that coerces to booleans and
>   reads NO position/score from the client, the `setSimulationInterval` tick where every outcome is
>   computed, and `onJoin`/`onLeave` that also clean up the server-only `Map`s.
> - Move my movement/collision math into pure functions in a `sim/` folder and call them from `step()`, so
>   they're unit-testable. Don't inline heavy math in the room.
> - Set `maxClients` to my game's player cap.
> - Check my `tsconfig.json`: if I'm on `@colyseus/schema` ^3 with `@type` decorators, confirm
>   `experimentalDecorators: true` AND `useDefineForClassFields: false`. If either is wrong, fix it OR
>   switch me to the `defineTypes` form — and tell me which you did and why.
> - Register the room in my server entry with `gameServer.define("<name>", MyRoom)`.

**What to verify after:**

- **The client cannot send a position.** Search every `onMessage` handler — none may read an `x`, `y`,
  `score`, or outcome from the payload. Inputs are coerced to booleans only. Try sending a fake position
  from the browser console; the player must not teleport.
- **State actually syncs.** Move on the server and confirm the client sees it. If the server moves but the
  client is frozen, you hit the `useDefineForClassFields` decorator gotcha — fix tsconfig or use
  `defineTypes` (see README "The gotcha").
- **The tick owns all outcomes.** Score, damage, and game-over are set inside `step()` (or functions it
  calls), never in a message handler. The win/lose flag is the server's to set.
- **No bookkeeping leaks.** `onLeave` deletes the player from `state.players` AND from every server-only
  `Map` (inputs, timers). Join/leave a few times and confirm those Maps don't grow.
- **Sim functions have tests.** The pure movement/collision functions `step()` calls are covered by
  `workflows/verify-server-logic.md` — same inputs in, same state out.
