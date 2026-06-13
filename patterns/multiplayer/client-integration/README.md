# Pattern — Client integration (join + render an authoritative room)

> Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.

The browser half of multiplayer: connect to the authoritative Colyseus room, send input intents, and render
its broadcast state in an Excalibur scene. The client holds **no** game truth — it's a window onto the
server's world plus a keyboard wired to it.

## Files

- `net.ts` — the only module that talks to the server: `joinGame()` via `client.joinOrCreate("game")`,
  and the `Input` type that must match the room's intent shape.
- `render-glue.ts` — wires the room into an Excalibur scene: input-on-change, player rendering (local vs
  remote + camera follow), and the generic mirror for every other collection.
- `adapt.prompt.md` — the prompt to graft it into your scene.

## How it fits together

1. **`joinGame()`** opens one connection and returns the `Room`. `joinOrCreate` gives you the whole co-op
   flow for free: first player creates the room, second joins it — no lobby code, no matchmaking.
2. **Input on change** (in `preupdate`): encode the held keys to a tiny string and only `room.send("intent")`
   when it differs from last frame. The server holds your last intent until you send a new one, so a steady
   key state costs zero messages. Sending every frame just floods the room.
3. **Render players** (in `postupdate`): loop `room.state.players`. Match the local one by
   `sessionId === room.sessionId` to give it a different sprite and the camera
   (`camera.strategy.elasticToActor`). Remote players are mirrored identically, minus the camera.
4. **Render everything else** with `syncEntities` (`snippets/game/state-render-mirror.ts`) — one call per
   synced collection.

## The rule that matters most

> **The client renders; it does not decide.** Every Actor position comes from `room.state`. `invuln`, score,
> game-over — all server-set flags the client only displays. The client's entire authority is "which keys
> are down," sent as an intent.

## Be honest about latency — there's no prediction here (and that's deliberate)

Your own player's position **snaps to whatever the server last broadcast**. So your keypress visibly lags by
one round-trip — you press right, the intent flies to the server, the server moves you next tick, the new
position flies back, *then* your Actor moves. There is **no client-side prediction or interpolation** in this
pattern.

That's a deliberate scope choice, not an oversight. Smoothing it properly means **client-side prediction +
server reconciliation** (predict locally, replay unacknowledged inputs when the server's authoritative
position arrives) — that's real netcode, with its own class of bugs (misprediction snapback, rollback). It
is **out of scope for this tier and lives in Premium.** Don't fake it by trusting the client's local
position — that quietly throws away the authority the whole architecture exists to protect.

What you *can* do in-scope:
- For LAN / single-region play the snap is barely perceptible — ship it.
- If it feels laggy, **raise the server tick rate** before reaching for prediction.
- `elasticToActor` eases the *camera* (not the player), so the snap-to-server positions don't make the view
  judder.

## Keeping the camera inside the world

`elasticToActor` follows your player but will happily scroll past the edge of your map and show dead space.
For a bounded world, also add Excalibur's built-in bounds strategy so the view stops at the walls:

```ts
import { BoundingBox } from "excalibur";
const cam = game.currentScene.camera;
cam.strategy.elasticToActor(localActor, 0.85, 0.85);
cam.strategy.limitCameraBounds(new BoundingBox(0, 0, WORLD_W, WORLD_H)); // clamp to the world
```

Reach for the engine's `limitCameraBounds` rather than hand-rolling clamp math — P2P demos hand-roll a
`Player_CameraStrategy` with manual edge limits because their engine version predates it; on Excalibur 0.32
the built-in does it cleanly.

## What you still need to wire

- **Sprite factories** — `render-glue.ts` declares `PLAYER_LOCAL`, `ENEMY`, etc. as stand-ins. Point them at
  your real Excalibur sprites. For idle/walk animation instead of static frames, see
  `patterns/game/animated-sprite/`.
- **Real key bindings** — the example inlines key codes to stay import-light; use `Keys.W` etc. from
  `excalibur` (and add arrow-key fallbacks, a `Space`-to-act on `wasPressed`, whatever your game needs).
- **The mirror snippet** — fix the import path to wherever you placed
  `snippets/game/state-render-mirror.ts`.
- **The collection names** (`s.enemies`, `s.pickups`) must match the `MapSchema`s your room actually syncs.
- **The HUD** — read `room.state` counters (score, hearts) into a DOM overlay; see
  `patterns/game/html-hud/`.

## Related

- `patterns/multiplayer/colyseus-room/` — the server this connects to; the `Input` type here must match its
  intent shape, and `"game"` must match its `gameServer.define(...)` name.
- `snippets/game/state-render-mirror.ts` — `syncEntities`, used here for every non-player collection.
- `snippets/game/server-bootstrap.ts` — where the room is registered and served.
- `patterns/game/html-hud/` — rendering counters/score from `room.state` into a DOM overlay.
- `patterns/game/input-controller/` + `snippets/game/direction-queue.ts` — the input side of "which keys are
  down → an intent."
- `reference/client-authoritative-p2p.md` — the OTHER way to do multiplayer (peer-to-peer, client owns
  state) and why this stack rejects it.
