// Pure movement simulation. No Colyseus, no I/O — just math, so it's unit-testable.
// The SERVER runs this each tick; the client only renders the positions it produces.
//
// The contract: stepPosition is a pure function of (state, input, dt). Same inputs in →
// same position out. No Date.now(), no Math.random(), no reading the room's state — that
// purity is the entire reason movement.test.ts can exist.
//
// Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.

export interface Vec2 {
  x: number;
  y: number;
}

// What a player is pressing this tick. The server trusts these booleans and NOTHING else —
// it computes the resulting position itself, so the client can never claim a position.
export interface Input {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export const NO_INPUT: Input = { up: false, down: false, left: false, right: false };

// Your world's bounds + tuning. In the real build these come from the chunk world; inlined
// here so this file stands alone. Replace with your game's arena size and feel.
export const ARENA = { w: 2560, h: 1440 };
export const PLAYER_SPEED = 160; // px per second
export const PLAYER_HALF = 10; // half of the 20px player square, for wall clamping

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

// Clamp any position inside the arena walls. Pure; reused for players and (in the real
// build) monsters, so the "you can't leave the world" rule lives in exactly one place.
export function clampToArena(pos: Vec2): Vec2 {
  return {
    x: clamp(pos.x, PLAYER_HALF, ARENA.w - PLAYER_HALF),
    y: clamp(pos.y, PLAYER_HALF, ARENA.h - PLAYER_HALF),
  };
}

// Advance a position by one tick of `dt` seconds given the held input. Diagonals are
// normalized so corner movement isn't faster, and the result is clamped inside the arena.
// Deterministic: same inputs in → same position out. That's what makes it testable.
export function stepPosition(pos: Vec2, input: Input, dt: number): Vec2 {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  return {
    x: clamp(pos.x + dx * PLAYER_SPEED * dt, PLAYER_HALF, ARENA.w - PLAYER_HALF),
    y: clamp(pos.y + dy * PLAYER_SPEED * dt, PLAYER_HALF, ARENA.h - PLAYER_HALF),
  };
}
