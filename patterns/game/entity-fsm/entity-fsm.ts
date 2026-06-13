// Pattern — entity behaviour as a SERVER-SIDE finite state machine.
//
// Two worked examples on top of the tiny `StateMachine` (snippets/game/state-machine.ts):
//   (a) an enemy: WANDER → CHASE → DEAD
//   (b) a run lifecycle: PLAYING → GAME_OVER → RESETTING → PLAYING
//
// Both run on the SERVER. The client never decides behaviour — it's told the resulting state
// (a position, a `gameOver` flag) and renders it. The server owns game truth.
//
// The steering math (nearest target, unit vector toward it) is the same deterministic geometry
// the Driftdelve build uses — see reference/enemy-ai-as-geometry.md. It is NOT a model call
// (companion rule 3): movement is deterministic, so it's plain math.
//
// Authored for the games companion, informed by the Driftdelve build, 2026-06-13.

import { StateMachine, type State } from "../../../snippets/game/state-machine";

// --- shared geometry (mirrors reference/enemy-ai-as-geometry.md) ---------------------------
export interface Pt {
  x: number;
  y: number;
}

const CHASE_RADIUS = 120; // px — a player this close gives the enemy chase
const WANDER_SPEED = 45; // px/s
const CHASE_SPEED = 110; // px/s (< the player's speed, so you can outrun it)

function nearestWithin(from: Pt, points: Pt[], radius: number): Pt | null {
  let best: Pt | null = null;
  let bestSq = radius * radius;
  for (const p of points) {
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const sq = dx * dx + dy * dy;
    if (sq <= bestSq) {
      bestSq = sq;
      best = p;
    }
  }
  return best;
}

function towards(from: Pt, to: Pt): Pt {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  return len === 0 ? { x: 0, y: 0 } : { x: dx / len, y: dy / len };
}

// ===========================================================================================
// (a) ENEMY: WANDER → CHASE → DEAD
// ===========================================================================================
//
// The Ctx is everything the states read or mutate. In the real room this is your Colyseus
// `Monster` schema instance plus a view of the players; here it's a plain object so the file
// is self-contained and unit-testable.

export type EnemyState = "WANDER" | "CHASE" | "DEAD";

export interface EnemyCtx {
  self: { x: number; y: number };
  players: Pt[]; // live positions, refreshed each tick by the room
  hp: number; // set to 0 when a projectile lands; the state reacts
  wanderAngle: number; // current drift heading
  wanderUntil: number; // ms timestamp: pick a new heading after this
  now: number; // ms, refreshed each tick
  // hooks the room provides so onEnter side effects stay out of the pure state logic
  onDeath?: (ctx: EnemyCtx) => void; // e.g. award score, remove from schema
  playSound?: (name: string) => void; // e.g. a growl when the chase begins
}

export function enemyStates(rand: () => number): Record<EnemyState, State<EnemyState, EnemyCtx>> {
  // move `self` by a velocity for this tick (the room clamps to walls afterwards)
  const move = (c: EnemyCtx, vx: number, vy: number, dt: number) => {
    c.self.x += vx * dt;
    c.self.y += vy * dt;
  };

  return {
    WANDER: {
      onUpdate(c, dt): EnemyState | void {
        if (c.hp <= 0) return "DEAD";
        // a player came into range → switch to the hunt
        if (nearestWithin(c.self, c.players, CHASE_RADIUS)) return "CHASE";

        // otherwise drift; pick a fresh heading when the timer runs out
        if (c.now >= c.wanderUntil) {
          c.wanderAngle = rand() * Math.PI * 2;
          c.wanderUntil = c.now + 800 + rand() * 1200;
        }
        move(c, Math.cos(c.wanderAngle) * WANDER_SPEED, Math.sin(c.wanderAngle) * WANDER_SPEED, dt);
      },
    },

    CHASE: {
      // The payoff of states: this hook runs ONCE, the instant the chase begins — for free.
      // In the hand-rolled `if (prey)` version there was nowhere to put "growl on first sight".
      onEnter(c) {
        c.playSound?.("enemy_alert");
      },
      onUpdate(c, dt): EnemyState | void {
        if (c.hp <= 0) return "DEAD";
        const prey = nearestWithin(c.self, c.players, CHASE_RADIUS);
        if (!prey) return "WANDER"; // lost them → back to drifting
        const dir = towards(c.self, prey);
        move(c, dir.x * CHASE_SPEED, dir.y * CHASE_SPEED, dt);
      },
    },

    DEAD: {
      // Terminal: scoring/cleanup happens once, here, not scattered across the tick loop.
      onEnter(c) {
        c.onDeath?.(c);
      },
      // no onUpdate — a DEAD enemy does nothing; the room deletes it after this state is seen
    },
  };
}

// Build one per enemy. Call `fsm.update(ctx, dt)` from the room's simulation tick, after you
// refresh `ctx.players`, `ctx.hp`, and `ctx.now`.
export function makeEnemyFsm(ctx: EnemyCtx, rand: () => number = Math.random) {
  return new StateMachine<EnemyState, EnemyCtx>(enemyStates(rand), "WANDER", ctx);
}

// ===========================================================================================
// (b) RUN LIFECYCLE: PLAYING → GAME_OVER → RESETTING → PLAYING
// ===========================================================================================
//
// The hand-rolled Driftdelve version was a `gameOver` boolean plus a `clock.setTimeout` that
// fired `resetRun()`. It worked, but "are we resetting right now?" wasn't representable, and
// the reset side effects lived in one big function with no clear entry point. As an FSM the
// phases are named, and each phase's setup lives in its `onEnter`.

export type RunState = "PLAYING" | "GAME_OVER" | "RESETTING" | "PLAYING_AGAIN";

export interface RunCtx {
  hearts: number;
  gameOver: boolean; // mirrored into synced state for the client's "RUN ENDED" banner
  now: number; // ms, refreshed each tick
  gameOverAt: number; // ms the run ended; drives the reset delay
  resetDelayMs: number;
  rebuildDungeon: () => void; // re-roll chunks, respawn players, clear projectiles
  onBanner?: (show: boolean) => void; // toggle the client-facing flag
}

// Note we use a distinct "PLAYING_AGAIN" name only so the type lists the loop-back target;
// in practice you can reuse "PLAYING". Kept separate here to make the cycle obvious.
export const runStates: Record<RunState, State<RunState, RunCtx>> = {
  PLAYING: {
    onEnter(c) {
      c.gameOver = false;
      c.onBanner?.(false);
    },
    onUpdate(c): RunState | void {
      if (c.hearts <= 0) return "GAME_OVER";
    },
  },

  GAME_OVER: {
    // Entered the instant hearts hit zero: flip the flag the client renders, stamp the time.
    onEnter(c) {
      c.gameOver = true;
      c.gameOverAt = c.now;
      c.onBanner?.(true);
    },
    onUpdate(c): RunState | void {
      // hold the banner for the delay, THEN rebuild — no setTimeout, the tick is the clock
      if (c.now - c.gameOverAt >= c.resetDelayMs) return "RESETTING";
    },
  },

  RESETTING: {
    // A real, observable phase (the old boolean couldn't express "mid-reset").
    onEnter(c) {
      c.rebuildDungeon();
      c.hearts = 3;
    },
    onUpdate(): RunState {
      return "PLAYING"; // one tick of RESETTING, then straight back into play
    },
  },

  PLAYING_AGAIN: {
    onUpdate: () => "PLAYING",
  },
};

export function makeRunFsm(ctx: RunCtx) {
  return new StateMachine<RunState, RunCtx>(runStates, "PLAYING", ctx);
}

// --- Wiring sketch (inside your Colyseus room) ---------------------------------------------
// onCreate() {
//   const runCtx: RunCtx = { hearts: 3, gameOver: false, now: Date.now(), gameOverAt: 0,
//     resetDelayMs: 1800, rebuildDungeon: () => this.rebuild(),
//     onBanner: show => (this.state.gameOver = show) };
//   this.run = makeRunFsm(runCtx);
//   this.setSimulationInterval(ms => this.step(ms / 1000), 1000 / 60);
// }
// step(dt: number) {
//   const now = Date.now();
//   this.runCtx.now = now; this.runCtx.hearts = this.state.hearts;
//   this.run.update(this.runCtx, dt);
//   if (!this.run.is("PLAYING")) return; // frozen while ending/resetting
//   for (const [id, fsm] of this.enemyFsms) {
//     const ctx = this.enemyCtx.get(id)!;
//     ctx.now = now; ctx.players = this.playerPoints(); ctx.hp = this.hpOf(id);
//     fsm.update(ctx, dt);
//     if (fsm.is("DEAD")) { this.state.monsters.delete(id); this.enemyFsms.delete(id); }
//   }
// }
