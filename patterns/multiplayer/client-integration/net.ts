// Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.
//
// The ONLY place the client talks to the server. The browser holds no authoritative state:
// it opens a connection to the Colyseus room (which owns the game), sends input intents, and
// renders whatever state the server broadcasts back. Keeping all the networking here means the
// rest of the client never has to know there's a server at all — it just reads `room.state`.

import { Client, type Room } from "colyseus.js";

// Same origin in prod (Hono + Colyseus share one port), overridable for local dev.
const endpoint = import.meta.env.VITE_COLYSEUS_URL ?? "ws://localhost:3000";

// What the player is pressing — MUST match the server room's Intent shape. The server trusts
// these booleans and nothing else; it computes the resulting position itself.
export interface Input {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

// Join (or create) the shared room. Returns the Room so the caller can read `room.state` for
// rendering and `room.send("intent", …)` to act. `joinOrCreate` makes the first player create
// the room and the second join it — exactly the co-op flow you want, no lobby code.
export async function joinGame(): Promise<Room> {
  const client = new Client(endpoint);
  return client.joinOrCreate("game"); // name must match gameServer.define("game", …)
}
