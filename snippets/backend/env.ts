// env.ts — validate environment variables ONCE, at startup, with Zod.
// Common practice (every serious Hono/Node backend does this). Authored for the Vibe stack.
// Why: instead of `process.env.DATABASE_URL!` scattered everywhere (string | undefined, typo-prone), you
// parse and validate at boot. If a var is missing or malformed, the app fails immediately with a clear
// message — not three requests later with a confusing crash. Import `env` everywhere instead of process.env.

import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32, "must be 32+ random chars"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  console.error(z.treeifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;

// Usage:  import { env } from "./env";  →  env.DATABASE_URL  (typed string, guaranteed present)
// Rule: this is the ONLY file that reads process.env. Everything else imports `env`.
