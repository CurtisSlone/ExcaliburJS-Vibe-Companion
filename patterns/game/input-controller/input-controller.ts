// Pattern — an input controller that emits INTENTS, not actions.
//
// The job: turn raw device input (keys held this frame) into a compact, named "what the player
// is asking for" object — the INTENT — and ship only the *changes* to the server. The server
// decides what the intent actually does. The controller is the first half of the loop; it never
// moves the player itself.
//
// Why intents, not actions: in an authoritative multiplayer game the client must not be the one
// that says "I moved 4px right" or "I fired" — that's how cheating and desync get in. The client
// says "I'm holding right" / "I want to throw"; the SERVER simulates the outcome and syncs it back.
//
// Engine-agnostic core (a poll function + a diff helper); an Excalibur wiring example at the end.
//
// Authored for the games companion, informed by the Driftdelve build, 2026-06-13.

// --- 1. The intent: a compact, serialisable description of what the player wants -------------
// Booleans for held directions; one-shot actions are handled as edge events (see below), so the
// steady-state intent stays tiny and diffs cleanly.
export interface MoveIntent {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export const NO_INTENT: MoveIntent = { up: false, down: false, left: false, right: false };

// --- 2. Bindings: the ONE place that maps physical input to intent fields -------------------
// Keyboard now; the shape is deliberately generic so gamepad/touch slot in as more binding tables
// feeding the same intent. Each intent field lists the device codes that satisfy it (OR'd).
export interface Bindings {
  up: string[];
  down: string[];
  left: string[];
  right: string[];
  // one-shot actions: pressed-this-frame, not held. Kept separate from the held intent.
  throw?: string[];
}

// Default keyboard bindings: WASD + arrows to move, Space to throw. Codes are KeyboardEvent.code
// values (engine-agnostic); the Excalibur adapter below maps Excalibur `Keys` to the same idea.
export const DEFAULT_KEYBOARD: Bindings = {
  up: ["KeyW", "ArrowUp"],
  down: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  throw: ["Space"],
};

// --- 3. Build the held intent from "which codes are down right now" -------------------------
// `isHeld` is whatever your engine exposes (an event listener's Set, Excalibur's keyboard, etc).
// The controller doesn't care HOW you know a key is down — only that you can ask.
export function readMoveIntent(bindings: Bindings, isHeld: (code: string) => boolean): MoveIntent {
  const any = (codes: string[]) => codes.some(isHeld);
  return {
    up: any(bindings.up),
    down: any(bindings.down),
    left: any(bindings.left),
    right: any(bindings.right),
  };
}

// --- 4. sendOnChange: diff the intent, only transmit when it changes -------------------------
// Held intent changes a handful of times a second (key down/up), not 60×/s. Sending every frame
// wastes bandwidth and the server's message handler; sending on change is all you need because
// the server keeps applying the last intent until told otherwise. Mirrors the Driftdelve build.
export function makeIntentSender(send: (intent: MoveIntent) => void) {
  let last = "";
  return (intent: MoveIntent): boolean => {
    const encoded = `${+intent.up}${+intent.down}${+intent.left}${+intent.right}`;
    if (encoded === last) return false; // unchanged → say nothing
    last = encoded;
    send(intent);
    return true;
  };
}

// ============================================================================================
// Excalibur wiring — drop this into your renderer's preupdate. `room` is your colyseus.js Room.
// ============================================================================================
//
// import { Keys } from "excalibur";
//
// // Map our engine-agnostic codes to Excalibur Keys for the held check…
// const EX: Record<string, Keys> = {
//   KeyW: Keys.W, ArrowUp: Keys.Up, KeyS: Keys.S, ArrowDown: Keys.Down,
//   KeyA: Keys.A, ArrowLeft: Keys.Left, KeyD: Keys.D, ArrowRight: Keys.Right, Space: Keys.Space,
// };
//
// const sendIntent = makeIntentSender(intent => room.send("input", intent));
//
// game.on("preupdate", () => {
//   const isHeld = (code: string) => game.input.keyboard.isHeld(EX[code]);
//   const intent = readMoveIntent(DEFAULT_KEYBOARD, isHeld);
//   sendIntent(intent); // diffed: only goes out when the held set changes
//
//   // one-shot action: send the INTENT to throw on the frame the key goes down.
//   // The server owns facing, cooldown, and whether a projectile actually spawns.
//   const throwBinding = DEFAULT_KEYBOARD.throw ?? [];
//   if (throwBinding.some(code => game.input.keyboard.wasPressed(EX[code]))) {
//     room.send("throw");
//   }
// });
//
// --- Extension points (intentionally left as comments, not code) ----------------------------
// • Gamepad: add a `DEFAULT_GAMEPAD` Bindings table keyed by button names; build a second
//   `isHeld` over `game.input.gamepads`, OR its MoveIntent with the keyboard's, send the union.
// • Touch: an on-screen d-pad sets booleans directly into a MoveIntent; feed it through the same
//   `makeIntentSender`. Either way the *intent shape the server sees never changes* — that's the
//   point of routing every device through one intent.
