// requireUser — the Hono middleware that protects routes. This is the piece every "owner-scoped"
// route leans on (see patterns/backend/validated-hono-route).
// It reads the better-auth session from the request and puts the user on the context, or 401s.
// Original code following better-auth's `auth.api.getSession` API.

import { createMiddleware } from "hono/factory";
import { auth } from "./auth";

// Make c.var.user / c.var.session type-safe across your app.
type Session = typeof auth.$Infer.Session.session;
type User = typeof auth.$Infer.Session.user;

export type AuthVariables = { user: User; session: Session };

export const requireUser = createMiddleware<{ Variables: AuthVariables }>(
  async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) {
      return c.json({ error: "unauthorized" }, 401);
    }
    c.set("user", session.user);
    c.set("session", session.session);
    await next();
  },
);

// Usage — protect a route group, then read the owner from context:
//   const tasks = new Hono<{ Variables: AuthVariables }>().use("*", requireUser);
//   tasks.get("/", (c) => {
//     const userId = c.var.user.id;            // the owner — scope every query by this
//     ...
//   });
// Note: validated-hono-route reads `c.var.userId`. With better-auth, the owner id is `c.var.user.id`.
// Either set userId yourself here (c.set("userId", session.user.id)) or use c.var.user.id in routes.
