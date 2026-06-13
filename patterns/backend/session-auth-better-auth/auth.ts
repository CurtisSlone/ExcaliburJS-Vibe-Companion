// Pattern — session auth with better-auth (Stage 5).
// better-auth gives you email+password sign-up/sign-in with sessions stored in your own Postgres via
// Drizzle — no third-party auth service, no JWT to hand-roll. This is the `requireUser` the
// `validated-hono-route` pattern depends on.
// Integration shape informed by ts-backend-harness (Hono + better-auth + Drizzle); code is original,
// following better-auth's documented API.
// Install:  pnpm add better-auth
// Env:      BETTER_AUTH_SECRET (32+ random chars), BETTER_AUTH_URL (e.g. http://localhost:3000)

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../../database/drizzle-schema-and-migration/db";
import * as schema from "./auth-schema";

export const auth = betterAuth({
  // Store users/sessions in YOUR Postgres, through Drizzle.
  database: drizzleAdapter(db, { provider: "pg", schema, usePlural: true }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  // The simplest auth a SaaS needs. (Add socialProviders later if you want "Sign in with Google".)
  emailAndPassword: { enabled: true },
});

// Tip: instead of hand-writing auth-schema.ts, you can generate it:
//   npx @better-auth/cli generate
// It emits the Drizzle tables better-auth needs (users, sessions, accounts, verifications).
