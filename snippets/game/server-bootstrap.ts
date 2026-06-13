// Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.
//
// Hono (REST) and Colyseus (realtime WebSockets) on ONE Node HTTP server / ONE port.
// Hono answers normal HTTP; Colyseus attaches its WebSocket transport to the SAME server,
// so your REST API and your authoritative game room share a host, a port, and a deploy unit.
//
// The Colyseus server is AUTHORITATIVE: it owns game truth. Clients connect to the "game"
// room, send intents, and render the state it broadcasts back. The REST side is for the
// non-realtime stuff (health checks now; auth / leaderboards / lobby later).

import { createServer } from "node:http";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { getRequestListener } from "@hono/node-server";
import { Server } from "@colyseus/core";
import { Hono } from "hono";
import { GameRoom } from "./rooms/GameRoom.js";

// Load the repo-root .env (PORT, DATABASE_URL, …). Node ≥20.12 has this built in — no
// `dotenv` dependency. cwd is the package dir for both `dev` and `start`, so `../.env`
// is the monorepo-root file. If there's no file (e.g. prod with real env vars set), the
// throw is swallowed and we fall back to the actual process environment.
try {
  process.loadEnvFile("../.env");
} catch {
  // no .env file — use the ambient environment
}

// --- Hono: plain HTTP (health now, REST/auth later) ------------------------
const app = new Hono();
app.get("/api/health", (c) => c.json({ status: "ok" }));

// --- One HTTP server, two protocols ----------------------------------------
// `getRequestListener(app.fetch)` turns Hono's fetch handler into a Node request
// listener. We hand that to a single `createServer`, then give the SAME server to
// Colyseus's WebSocket transport. Result: HTTP requests hit Hono, WS upgrades hit
// Colyseus, one port serves both.
const httpServer = createServer(getRequestListener(app.fetch));

const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer }),
});

// Register your room under a name the client joins by (`client.joinOrCreate("game")`).
gameServer.define("game", GameRoom);

const port = Number(process.env.PORT ?? 3000);
gameServer.listen(port).then(() => {
  console.log(`server on http://localhost:${port}  (Hono /api/health · Colyseus ws "game")`);
});
