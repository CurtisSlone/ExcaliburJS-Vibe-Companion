// Structured logging with pino — JSON logs in production (greppable, parseable by your host),
// pretty logs in dev. Authored for the stack.
// Install:  pnpm add pino  &&  pnpm add -D pino-pretty
// Dev: pipe through pino-pretty →  "tsx watch src/index.ts | pino-pretty"

import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
});

// Usage:
//   logger.info({ userId }, "task created");
//   logger.error({ err }, "failed to send");
// Why structured (object + message) over console.log: in production these become JSON lines your host
// can search and alert on. Don't log secrets or passwords — ever.
