# Adapt-it prompt — Client integration (join + render an authoritative room)

---

**Prompt:**

> Using `vibe-companion/patterns/multiplayer/client-integration/net.ts` and `render-glue.ts` as templates,
> wire my Excalibur client to my authoritative Colyseus room.
> - Put `net.ts` where my client's other modules live. Set the room name in `joinOrCreate` to match my
>   server's `gameServer.define(...)` name, and confirm `VITE_COLYSEUS_URL` resolves in dev (falls back to
>   `ws://localhost:3000`). Make `Input` match my room's intent shape exactly.
> - Graft the render glue into my scene's `preupdate`/`postupdate` (or Scene `onPreUpdate`/`onPostUpdate`):
>   - input-on-change: encode held keys, only `room.send("intent", …)` when it differs from last frame;
>   - players: loop `room.state.players`, match the local one by `room.sessionId` for its sprite + camera
>     (`elasticToActor`), mirror remotes the same way;
>   - every other synced collection: one `syncEntities` call each, pointing at my real collection names and
>     sprites.
> - Use real `Keys` from `excalibur` and my actual sprite factories — replace the stand-ins.
> - Do NOT add client-side prediction, interpolation, or local position trust. If a position looks laggy,
>   leave a comment noting it's the server round-trip (that smoothing is Premium netcode), and don't fake it.

**What to verify after:**

- **Two browser tabs see each other.** Open two, move in one, watch the other. Both players appear; the
  local one (by `room.sessionId`) has the right sprite and the camera; remotes are mirrored without it.
- **Input is sent on change, not per frame.** Log/inspect outgoing messages: holding a key steadily should
  send ONE `intent`, not one per frame. Releasing sends one more.
- **Everything renders from `room.state`.** No Actor position, score, or flag is computed client-side. Kill
  the server mid-play — the client should stop moving, not keep simulating.
- **The snap is understood, not hidden.** Confirm your own player position comes from `room.state` (it will
  feel slightly laggy on a remote server — that's correct). Nobody has "fixed" it by trusting the local
  keypress; that would discard the server's authority. If it's too jittery, raise the server tick rate.
- **Collections and room name match the server.** A mismatched `joinOrCreate` name = silent "no room"; a
  mismatched `s.<collection>` name = nothing renders for that kind.
