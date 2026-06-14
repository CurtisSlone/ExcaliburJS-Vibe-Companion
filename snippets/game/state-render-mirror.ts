// Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.
//
// Mirror a Colyseus MapSchema of {x,y} entities onto Excalibur Actors.
//
// The client holds NO game state. Every frame it just reflects `room.state` onto Actors:
// create an Actor the first time the server mentions an id, move it to the server's position,
// and kill+forget it when the server drops the id. The server is the single source of truth;
// this is pure rendering. There is no client-side spawning, despawning, or movement logic —
// if it's not in `room.state`, it isn't on screen.
//
// Use it for every collection of positioned things the server syncs (enemies, pickups,
// projectiles, …). Players usually get their own loop because the local player needs a few
// extras (camera follow, "is this me?"), but the create/move/remove shape is identical.

import { Actor, type Sprite, vec } from "excalibur";

// The minimum a synced entity must expose to be rendered: a position.
interface XY {
  x: number;
  y: number;
}

// The slice of a Colyseus MapSchema we actually use. Keeping it structural (not importing
// MapSchema) means this works with whatever schema version you're on and stays trivially testable.
interface SyncedMap<T> {
  forEach: (cb: (entity: T, id: string) => void) => void;
  has: (id: string) => boolean;
}

/**
 * Reconcile a synced map of entities against a map of Actors, in place.
 *
 * @param collection  the `room.state.<entities>` MapSchema (may be undefined before first sync)
 * @param actors      a Map you own, id → Actor, persisted across frames
 * @param makeSprite  builds the sprite for a freshly-seen entity (called once per id)
 * @param add         how to add an Actor to the world — usually `(a) => engine.add(a)`
 * @param z           optional z-index for new Actors
 */
export function syncEntities<T extends XY>(
  collection: SyncedMap<T> | undefined,
  actors: Map<string, Actor>,
  makeSprite: () => Sprite,
  add: (actor: Actor) => void,
  z = 0,
): void {
  if (!collection) return; // state not arrived yet

  // create on first sight, then snap every existing Actor to the server's position
  collection.forEach((entity, id) => {
    let actor = actors.get(id);
    if (!actor) {
      actor = new Actor({ pos: vec(entity.x, entity.y), z });
      actor.graphics.use(makeSprite());
      actors.set(id, actor);
      add(actor);
    }
    actor.pos.setTo(entity.x, entity.y); // positions are the server's, every frame
  });

  // the server dropped an id → remove its Actor
  for (const [id, actor] of actors) {
    if (!collection.has(id)) {
      actor.kill();
      actors.delete(id);
    }
  }
}

// ---------------------------------------------------------------------------------------------------------
// SMOOTHING — for the LOCAL player and the CAMERA. Added from the Warlord build, 2026-06-13.
//
// syncEntities() above SNAPS each Actor to the server position every frame — right for incidental entities,
// but it has a tail. The server patches state ~20×/s by default while you render at 60–240fps, so between
// patches the position doesn't change and anything that follows it (the camera) JUMPS once per patch: the
// whole world visibly steps. It's brutal on a high-refresh monitor (240Hz ≈ 12 identical frames then a leap)
// and a flat-coloured player hides it — a textured world + a real sprite expose it.
//
// Two fixes, BOTH needed:
//   1) On the SERVER, patch faster: `this.setPatchRate(1000 / 60)` in onCreate (solo/local → bandwidth is
//      free). Smaller, more frequent steps.
//   2) On the CLIENT, ease the rendered position toward the synced one with a TIME-CONSTANT — NOT a fixed
//      per-frame factor. A fixed factor converges in a few frames then waits for the next patch, which just
//      re-creates the step at high refresh. `easeFactor(dt, tau)` is frame-rate independent.
// And point the CAMERA at the eased position too, or the world scrolls in steps even when the sprite is smooth.

// How far to move toward the target THIS frame, frame-rate independent. dt = real ms since last frame
// (Excalibur: `engine.clock.elapsed()`); tau = smoothing time-constant in ms (~80 is a gentle glide).
export function easeFactor(dtMs: number, tauMs: number): number {
  return 1 - Math.exp(-dtMs / tauMs);
}

// Ease an Actor toward a target, snapping on a teleport (a portal / respawn — a jump bigger than any walk step).
export function smoothFollow(
  actor: Actor,
  target: { x: number; y: number },
  ease: number,
  teleportDist = 48,
): void {
  if (Math.hypot(target.x - actor.pos.x, target.y - actor.pos.y) > teleportDist) {
    actor.pos.setTo(target.x, target.y);
  } else {
    actor.pos.x += (target.x - actor.pos.x) * ease;
    actor.pos.y += (target.y - actor.pos.y) * ease;
  }
}

// Camera position that follows `target` but never shows outside the area; an area smaller than the view is
// centred. Feed it the EASED local-player position and assign the result to `camera.pos`.
export function clampedCameraPos(
  target: { x: number; y: number },
  area: { w: number; h: number },
  view: { w: number; h: number },
): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number) => (lo > hi ? lo : v < lo ? lo : v > hi ? hi : v);
  return {
    x: area.w <= view.w ? area.w / 2 : clamp(target.x, view.w / 2, area.w - view.w / 2),
    y: area.h <= view.h ? area.h / 2 : clamp(target.y, view.h / 2, area.h - view.h / 2),
  };
}
