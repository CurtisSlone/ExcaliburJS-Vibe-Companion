// Directional, state-driven sprite animation. Authored for the games companion, 2026-06-13.
// Standard Excalibur idiom (SpriteSheet → Animation → graphics.use), packaged as a reusable character.
// Technique studied from a third-party top-down demo; re-implemented from scratch, no code/art copied.
//
// THE IDEA: a character sheet is a grid of frames. You pre-build one Animation per (move-state, facing) —
// idle-down, walk-down, walk-up, … — and each frame you `graphics.use(...)` the one that matches the
// character's current facing + whether it's moving. Animation is pure PRESENTATION: in a multiplayer game
// you derive facing/moving from the SERVER's synced state, you don't make it authoritative.

import { Actor, Animation, ImageSource, SpriteSheet, vec } from "excalibur";

export type Facing = "down" | "up" | "left" | "right";
type MoveState = "idle" | "walk";

// Describe how YOUR character sheet is laid out. `row`/`frames` are which sprites to play for each anim.
export interface CharacterSheet {
  grid: { rows: number; columns: number; spriteWidth: number; spriteHeight: number };
  anims: Record<MoveState, Record<Facing, { row: number; frames: number[]; durationMs: number }>>;
}

// Build the lookup `{"walk-down": Animation, …}` once from the sheet.
export function buildCharacterAnimations(image: ImageSource, sheet: CharacterSheet): Record<string, Animation> {
  const ss = SpriteSheet.fromImageSource({ image, grid: sheet.grid });
  const anims: Record<string, Animation> = {};
  for (const state of ["idle", "walk"] as MoveState[]) {
    for (const facing of ["down", "up", "left", "right"] as Facing[]) {
      const a = sheet.anims[state][facing];
      const indices = a.frames.map((col) => a.row * sheet.grid.columns + col);
      anims[`${state}-${facing}`] = Animation.fromSpriteSheet(ss, indices, a.durationMs);
    }
  }
  return anims;
}

// An Actor that swaps to the right animation when told its (facing, moving). Cheap: it only swaps the
// graphic when the key actually changes, so calling setState() every frame is fine.
export class AnimatedCharacter extends Actor {
  private anims: Record<string, Animation>;
  private currentKey = "";

  constructor(image: ImageSource, sheet: CharacterSheet, scale = 1) {
    super({ scale: vec(scale, scale) });
    this.anims = buildCharacterAnimations(image, sheet);
  }

  setState(facing: Facing, moving: boolean): void {
    const key = `${moving ? "walk" : "idle"}-${facing}`;
    if (key !== this.currentKey && this.anims[key]) {
      this.currentKey = key;
      this.graphics.use(this.anims[key]);
    }
  }
}

// --- Deriving (facing, moving) from server state, on the client -----------------------------------------
//
// You usually DON'T need the server to send "facing" — infer it from how the entity is moving:
//
//   function facingFromVelocity(dx: number, dy: number, prev: Facing): Facing {
//     if (dx === 0 && dy === 0) return prev;                // not moving → keep last facing
//     if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
//     return dy > 0 ? "down" : "up";
//   }
//
// Each frame (e.g. in the state→actor mirror, see snippets/game/state-render-mirror.ts): compute the
// entity's delta from last frame, derive facing, and call actor.setState(facing, dx || dy !== 0).
//
// OPTIMISATION: many sheets only have down/up/side frames and FLIP the side one for left vs right
// (set `animation.flipHorizontal = true`). Build "side" once and flip — half the frames.
