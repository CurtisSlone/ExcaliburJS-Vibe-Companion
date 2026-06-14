// Directional, state-driven sprite animation. Authored for the games companion, 2026-06-13.
// Extended from the Warlord build (one-shot actions, per-frame timing, facing-from-input), 2026-06-13.
// Standard Excalibur idiom (SpriteSheet → Animation → graphics.use), packaged as a reusable character.
// Technique studied from a third-party top-down demo; re-implemented from scratch, no code/art copied.
//
// THE IDEA: a character sheet is a grid of frames. You pre-build one Animation per (move-state, facing) —
// idle-down, walk-down, walk-up, … — plus optional one-shot ACTIONS (an attack swing), and each frame you
// `graphics.use(...)` the one matching the character's current facing + state. Animation is pure
// PRESENTATION: in a multiplayer game you derive facing/moving from the SERVER's synced state (or, for the
// local player, from input) — you don't make it authoritative.

import { Actor, Animation, AnimationStrategy, type ImageSource, SpriteSheet, vec } from "excalibur";

export type Facing = "down" | "up" | "left" | "right";
type MoveState = "idle" | "walk";
const FACINGS: Facing[] = ["down", "up", "left", "right"];

// One animation's frames. `durationMs` is a single value for every frame, or a per-frame array — use the
// array to give an action weight (a heavy swing: long windup, snappy strike, slow recover).
export interface AnimSpec {
  row: number;
  frames: number[];
  durationMs: number | number[];
}

// Describe how YOUR character sheet is laid out. `attack` is an optional one-shot (plays once, holds the
// last frame): a swing, a cast, a thrust.
export interface CharacterSheet {
  grid: { rows: number; columns: number; spriteWidth: number; spriteHeight: number };
  anims: Record<MoveState, Record<Facing, AnimSpec>>;
  attack?: Record<Facing, AnimSpec>;
}

function buildAnim(ss: SpriteSheet, spec: AnimSpec, strategy: AnimationStrategy): Animation {
  const durs = Array.isArray(spec.durationMs)
    ? spec.durationMs
    : spec.frames.map(() => spec.durationMs as number);
  const frames = spec.frames.map((col, i) => ({ graphic: ss.getSprite(col, spec.row), duration: durs[i] }));
  return new Animation({ frames, strategy });
}

// Build the lookup `{"walk-down": Animation, "attack-up": Animation, …}` once from the sheet.
export function buildCharacterAnimations(image: ImageSource, sheet: CharacterSheet): Record<string, Animation> {
  const ss = SpriteSheet.fromImageSource({ image, grid: sheet.grid });
  const anims: Record<string, Animation> = {};
  for (const state of ["idle", "walk"] as MoveState[]) {
    for (const facing of FACINGS) {
      anims[`${state}-${facing}`] = buildAnim(ss, sheet.anims[state][facing], AnimationStrategy.Loop);
    }
  }
  if (sheet.attack) {
    for (const facing of FACINGS) {
      // Freeze = play once and hold the final frame until something else swaps the graphic.
      anims[`attack-${facing}`] = buildAnim(ss, sheet.attack[facing], AnimationStrategy.Freeze);
    }
  }
  return anims;
}

// An Actor that swaps to the right animation when told its (facing, moving). Cheap: it only swaps the
// graphic when the key actually changes, so calling setState()/playAttack() every frame is fine.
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

  // Play the one-shot action for `facing` from its first frame. No-ops if already playing that key, so it's
  // safe to call every frame for the action's duration. The owner runs the timer (how long the action locks)
  // and calls setState() again when it ends; this just drives the graphic.
  playAttack(facing: Facing): void {
    const key = `attack-${facing}`;
    const a = this.anims[key];
    if (!a || key === this.currentKey) return;
    this.currentKey = key;
    a.reset();
    this.graphics.use(a);
  }
}

// --- Deriving facing on the client ----------------------------------------------------------------------
//
// You usually DON'T need the server to send "facing" — derive it. There are two sources, use the right one:
//
//   • A REMOTE entity (one you don't control): infer from how its synced position MOVED this frame.
export function facingFromVelocity(dx: number, dy: number, prev: Facing): Facing {
  if (dx === 0 && dy === 0) return prev; // not moving → keep last facing
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

//   • The LOCAL player: derive from INPUT, not velocity. Position deltas wobble on diagonals and wall-slides,
//     which flip-flops the facing every frame and keeps restarting the walk cycle (frozen legs). Held keys
//     with a fixed priority can't flip-flop, and it's instant (no network round-trip). Lesson from Warlord.
export function facingFromInput(
  i: { up: boolean; down: boolean; left: boolean; right: boolean },
  prev: Facing,
): Facing {
  if (i.left && !i.right) return "left";
  if (i.right && !i.left) return "right";
  if (i.up && !i.down) return "up";
  if (i.down && !i.up) return "down";
  return prev; // no clear direction → keep last facing
}

// OPTIMISATION: many sheets only have down/up/side frames and FLIP the side one for left vs right
// (set `animation.flipHorizontal = true`). Build "side" once and flip — half the frames.
