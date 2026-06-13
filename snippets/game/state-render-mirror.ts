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
