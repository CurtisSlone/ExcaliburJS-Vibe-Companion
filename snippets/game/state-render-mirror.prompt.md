# Adapt-it prompt — State → render mirror (`syncEntities`)

Run this with your assistant to graft `state-render-mirror.ts` into your Excalibur scene.

---

**Prompt:**

> Add the `syncEntities` helper from `vibe-companion/snippets/game/state-render-mirror.ts` to my client
> (next to my scene/`main.ts` — check where my Excalibur setup lives).
> - In my render loop (the `postupdate` handler or a Scene's `onPostUpdate`), call `syncEntities` once per
>   synced collection my server broadcasts — e.g. `room.state.enemies`, `room.state.pickups`,
>   `room.state.projectiles`. Each gets its OWN `Map<string, Actor>` that persists across frames (declare
>   them at module/scene scope, NOT inside the loop).
> - Pass a `makeSprite` that returns the right sprite for that collection, and an `add` that adds to my
>   engine/scene (`(a) => game.add(a)`).
> - Do NOT add any client-side spawn/despawn/move logic. The whole point is that this mirrors server state
>   and nothing else. If I'm tempted to "predict" or move an Actor myself, stop and flag it.
> - Leave the local-player rendering as its own small loop if it needs camera follow or an "is this me?"
>   check — but keep the same create-on-first-sight / move / kill-on-drop shape.

**What to verify after:**

- **Entities appear, move, and disappear purely from server state.** Kill the server mid-play: nothing on
  the client should keep moving. If something does, you've leaked authoritative logic into the client.
- **No Actor leaks.** When the server removes an id, its Actor is `kill()`ed and removed from your Map.
  Watch the Map sizes over a minute of play — they should track the server's counts, not grow forever.
- **Each collection has its own persistent Map.** A Map declared inside the render loop re-creates every
  Actor every frame (flicker + leak). They must live outside the loop.
- **Positions snap to the server.** This is deliberate — there's no interpolation/prediction here (that's
  out of scope; see `patterns/multiplayer/client-integration/`). If movement looks too jittery, the fix is
  server tick rate, not client prediction.
