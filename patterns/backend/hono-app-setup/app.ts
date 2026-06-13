// Pattern — the Hono app entry: middleware order, a global error handler, a 404, mount points.
// Common practice across Hono backends; authored for the Vibe stack. This is the "front door" — the one
// place that decides what every request passes through and how failures turn into clean JSON.

import { Hono } from "hono";
import { logger } from "hono/logger";
import { HTTPException } from "hono/http-exception";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { env } from "./env"; // the validated env (snippets/backend/env.ts)
// import { auth } from "./auth";        // session-auth-better-auth
// import { tasks } from "./tasks";      // validated-hono-route

const app = new Hono();

// --- global middleware (order matters; first added runs first) ---
app.use("*", logger());

// --- health check ---
app.get("/api/health", (c) => c.json({ status: "ok" }));

// --- auth + feature routes ---
// app.on(["POST", "GET"], "/api/auth/**", (c) => auth.handler(c.req.raw));
// app.use("/api/tasks/*", requireUser);
// app.route("/api/tasks", tasks);

// --- 404: anything unmatched under /api ---
app.notFound((c) => c.json({ error: "not_found" }, 404));

// --- one global error handler: turn thrown errors into consistent JSON ---
app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status);
  }
  // unexpected: log the detail server-side, return a generic message (don't leak internals)
  console.error(err);
  return c.json({ error: "internal_server_error" }, 500);
});

// --- in production, serve the built frontend so the app is one deployable ---
if (env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "../web/dist" }));
}

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`server on http://localhost:${info.port}`);
});

export { app };
