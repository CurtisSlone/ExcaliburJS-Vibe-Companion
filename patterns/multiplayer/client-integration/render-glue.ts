// Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.
//
// The glue between the room and an Excalibur scene. Three jobs:
//   1. Send input ON CHANGE (not every frame) — preupdate.
//   2. Render players from state — local vs remote, camera follows the local one.
//   3. Render every other synced collection via syncEntities (the mirror).
//
// Honest note on latency: positions SNAP to whatever the server last sent. There is NO
// client-side prediction or interpolation here — your own player visibly lags your keypress by
// one round-trip. That's deliberate: the server is authoritative and we render its truth, full
// stop. Smoothing it (client prediction + server reconciliation) is real netcode and is out of
// scope for this tier — it lives in Premium. For LAN/regional play the snap is barely noticeable;
// if it bothers you, raise the server tick rate before you reach for prediction.

import { Actor, Engine, type Sprite, vec } from "excalibur";
import { syncEntities } from "../../snippets/game/state-render-mirror"; // adjust path to where you put it
import { type Input, joinGame } from "./net";

// Sprite factories — swap for your real sprites.
declare function PLAYER_LOCAL(): Sprite;
declare function PLAYER_REMOTE(): Sprite;
declare function ENEMY(): Sprite;
declare function PICKUP(): Sprite;

export async function connectAndRender(game: Engine): Promise<void> {
  const room = await joinGame();

  // --- 1. Input: send only when it CHANGES -------------------------------
  // Sending every frame floods the room with identical messages. Encode the input to a tiny
  // string and only send when it differs from the last one. The server holds the last intent
  // until you send a new one, so "nothing changed" needs no message.
  let lastSent = "";
  game.on("preupdate", () => {
    const kb = game.input.keyboard;
    const input: Input = {
      up: kb.isHeld(/* Keys.W */ 87) || false,
      down: kb.isHeld(/* Keys.S */ 83) || false,
      left: kb.isHeld(/* Keys.A */ 65) || false,
      right: kb.isHeld(/* Keys.D */ 68) || false,
    };
    const encoded = `${+input.up}${+input.down}${+input.left}${+input.right}`;
    if (encoded !== lastSent) {
      room.send("intent", input);
      lastSent = encoded;
    }
  });

  // --- 2 & 3. Render: mirror server state every frame --------------------
  const playerActors = new Map<string, Actor>();
  const enemyActors = new Map<string, Actor>();
  const pickupActors = new Map<string, Actor>();
  let cameraFollowing = false;

  type P = { x: number; y: number; invuln: boolean };

  game.on("postupdate", () => {
    const s = room.state;
    if (!s || !s.players) return; // first sync may not have arrived yet

    // Players get their own loop: the LOCAL player (matched by room.sessionId) gets the camera
    // and a different sprite; remote players are mirrored the same way but without the camera.
    s.players.forEach((p: P, sessionId: string) => {
      let actor = playerActors.get(sessionId);
      const isMe = sessionId === room.sessionId;
      if (!actor) {
        actor = new Actor({ pos: vec(p.x, p.y) });
        actor.graphics.use(isMe ? PLAYER_LOCAL() : PLAYER_REMOTE());
        playerActors.set(sessionId, actor);
        game.add(actor);
        // Camera follows YOUR player through the world. elasticToActor eases toward the target
        // so the snap-to-server positions don't make the camera judder.
        if (isMe && !cameraFollowing) {
          game.currentScene.camera.strategy.elasticToActor(actor, 0.85, 0.85);
          cameraFollowing = true;
        }
      }
      actor.pos.setTo(p.x, p.y); // snap to the server's position (no prediction)
      actor.graphics.opacity = p.invuln ? 0.35 : 1; // a server-set flag, just rendered
    });
    for (const [sessionId, actor] of playerActors) {
      if (!s.players.has(sessionId)) {
        actor.kill();
        playerActors.delete(sessionId);
      }
    }

    // Everything else: the generic mirror (snippets/game/state-render-mirror.ts).
    syncEntities(s.enemies, enemyActors, ENEMY, (a) => game.add(a), -1);
    syncEntities(s.pickups, pickupActors, PICKUP, (a) => game.add(a), 0);
  });
}
