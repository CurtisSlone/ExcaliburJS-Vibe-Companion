// CORS for Hono — only needed when your frontend is on a DIFFERENT origin than your API
// (the api-only deploy topology, or a separate frontend host). Same-origin (Hono serves the
// frontend, or the Vite dev proxy) needs NO cors. Authored for the stack.

import { cors } from "hono/cors";

// Apply before your routes:  app.use("/api/*", appCors)
export const appCors = cors({
  origin: process.env.FRONTEND_URL ?? "http://localhost:5173", // exact origin, NOT "*", when using cookies
  credentials: true, // required so the session cookie is sent/accepted cross-origin
  allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type"],
});

// Note: with credentials:true you CANNOT use origin "*". List your real frontend origin(s).
