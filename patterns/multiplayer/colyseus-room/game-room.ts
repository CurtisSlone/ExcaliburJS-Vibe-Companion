// Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.
//
// An authoritative Colyseus room. The SHAPE to copy:
//   1. A @colyseus/schema state class — the ONE source of truth, auto-broadcast to clients.
//   2. onMessage("intent", …) that TRUSTS NOTHING: it coerces inputs to booleans and never
//      accepts a position, score, or outcome from the client.
//   3. setSimulationInterval — a fixed tick that runs the sim and mutates state; the schema
//      diffs and broadcasts automatically. The server computes EVERY position/score/outcome here.
//   4. onJoin / onLeave — spawn and remove a player; clean up the server-only bookkeeping.

import { MapSchema, Schema, type } from "@colyseus/schema";
import { type Client, Room } from "@colyseus/core";

// --- Tuning (server-side only; the client is told results, never these) ----
const PLAYER_SPEED = 160; // px/s
const PLAYER_SIZE = 20;
const ENTITY_SIZE = 28;
const COUNTER_START = 3; // a shared co-op counter (think: hearts / shared lives)
const COUNTER_MAX = 3;
const INVULN_MS = 1200; // grace window after a hit
const WORLD = { w: 1600, h: 1600 };

// What the client may send. Only booleans — the server derives the position itself.
interface Intent {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}
const NO_INPUT: Intent = { up: false, down: false, left: false, right: false };

// --- Synced state: this is the truth; clients render exactly this ----------
//
// NOTE (schema 3 + decorators): the `@type(...)` decorators here REQUIRE
// `"useDefineForClassFields": false` in tsconfig (plus `"experimentalDecorators": true`).
// With the TS default (true), class-field initializers shadow the prototype accessors the
// decorators install and your state silently never syncs. See README "The gotcha".
// (If you'd rather not touch tsconfig, use the decorator-free `defineTypes` form — also in the README.)
export class Player extends Schema {
  @type("number") x = 0;
  @type("number") y = 0;
  @type("boolean") invuln = false;
}

export class Entity extends Schema {
  @type("number") x = 0;
  @type("number") y = 0;
}

export class GameState extends Schema {
  @type("number") counter = COUNTER_START; // shared pool — co-op wins or loses together
  @type("number") score = 0;
  @type("boolean") gameOver = false;
  @type({ map: Player }) players = new MapSchema<Player>();
  @type({ map: Entity }) entities = new MapSchema<Entity>();
}

// --- AABB overlap (pure; keep collision math out of the room) --------------
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
function aabbOverlap(a: Box, b: Box): boolean {
  return (
    Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h
  );
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export class GameRoom extends Room<GameState> {
  maxClients = 2; // co-op cap; raise for your game

  // Server-only bookkeeping — NOT synced. The client never sees or sends these.
  private inputs = new Map<string, Intent>();
  private invulnUntil = new Map<string, number>();
  private seq = 0;

  private nextId(): string {
    return String(this.seq++);
  }

  onCreate() {
    this.setState(new GameState());

    // Seed the world. The server decides what exists and where — never the client.
    for (let i = 0; i < 5; i++) {
      const e = new Entity();
      e.x = Math.random() * WORLD.w;
      e.y = Math.random() * WORLD.h;
      this.state.entities.set(this.nextId(), e);
    }

    // THE RULE: trust nothing. Coerce to booleans; we ignore anything else the client sends.
    this.onMessage("intent", (client, raw: Partial<Intent>) => {
      this.inputs.set(client.sessionId, {
        up: raw?.up === true,
        down: raw?.down === true,
        left: raw?.left === true,
        right: raw?.right === true,
      });
    });

    // Fixed-rate simulation. Mutate state here; the schema diffs + broadcasts automatically.
    this.setSimulationInterval((deltaMs) => this.step(deltaMs / 1000), 1000 / 60);
  }

  // The ONLY place positions, score, and outcomes are computed.
  private step(dt: number) {
    if (this.state.gameOver) return;
    const now = Date.now();

    this.state.players.forEach((player, sessionId) => {
      const input = this.inputs.get(sessionId) ?? NO_INPUT;

      // derive movement from the intent — normalize diagonals, clamp to the world
      let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (dx !== 0 && dy !== 0) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
      }
      player.x = clamp(player.x + dx * PLAYER_SPEED * dt, 0, WORLD.w);
      player.y = clamp(player.y + dy * PLAYER_SPEED * dt, 0, WORLD.h);

      const invulnerable = now < (this.invulnUntil.get(sessionId) ?? 0);
      player.invuln = invulnerable;
      const pbox = { x: player.x, y: player.y, w: PLAYER_SIZE, h: PLAYER_SIZE };

      // server-side outcome: bump an entity → lose a counter, then i-frames
      if (!invulnerable) {
        let hurt = false;
        this.state.entities.forEach((e) => {
          if (!hurt && aabbOverlap(pbox, { x: e.x, y: e.y, w: ENTITY_SIZE, h: ENTITY_SIZE })) {
            hurt = true;
          }
        });
        if (hurt) {
          this.state.counter -= 1;
          this.invulnUntil.set(sessionId, now + INVULN_MS);
          player.invuln = true;
          if (this.state.counter <= 0) {
            this.state.gameOver = true; // the server decides the run is over
          }
        }
      }
    });
  }

  onJoin(client: Client) {
    const player = new Player();
    player.x = WORLD.w / 2;
    player.y = WORLD.h / 2;
    player.invuln = true;
    this.state.players.set(client.sessionId, player);
    this.inputs.set(client.sessionId, { ...NO_INPUT });
    this.invulnUntil.set(client.sessionId, Date.now() + 2000); // spawn grace
    console.log(`[game] ${client.sessionId} joined (${this.state.players.size}/${this.maxClients})`);
  }

  onLeave(client: Client) {
    this.state.players.delete(client.sessionId);
    this.inputs.delete(client.sessionId); // clean up server-only maps, or they leak
    this.invulnUntil.delete(client.sessionId);
    console.log(`[game] ${client.sessionId} left (${this.state.players.size}/${this.maxClients})`);
  }
}
