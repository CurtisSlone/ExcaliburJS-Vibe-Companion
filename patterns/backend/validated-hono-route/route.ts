// Pattern — a validated, owner-scoped Hono route group.
// Three things every real CRUD endpoint needs, in one place:
//   1. Input validation at the boundary (Zod) — reject bad data before it reaches your logic.
//   2. Owner scoping — a user can only ever touch their own rows. Enforced on the SERVER, every read/write.
//   3. A consistent error + status shape — 404 that doesn't leak existence, 201 on create.
// Modelled on the school's todo worked example (/tasks). Swap "task" for your resource.
// Imports below are illustrative — wire them to your project's real db + auth middleware.

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, eq } from "drizzle-orm";

// import { db } from "../db";                  // your Drizzle instance
// import { tasks as tasksTable } from "../schema";
// import { requireUser } from "../middleware/auth"; // sets c.var.userId or throws 401

// --- input schemas: the boundary contract ----------------------------------
const createTask = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  due_date: z.coerce.date().optional(),
});

// PATCH accepts any subset of the creatable fields.
const updateTask = createTask.partial();

// --- the routes ------------------------------------------------------------
export const tasks = new Hono()
  // Every route below requires a logged-in user. requireUser puts the id on the context.
  .use("*", requireUser)

  // LIST — only the current user's rows. Never a global SELECT.
  .get("/", async (c) => {
    const userId = c.var.userId;
    const rows = await db
      .select()
      .from(tasksTable)
      .where(eq(tasksTable.user_id, userId));
    return c.json(rows);
  })

  // CREATE — server sets user_id from the session. NEVER trust it from the client body.
  .post("/", zValidator("json", createTask), async (c) => {
    const userId = c.var.userId;
    const input = c.req.valid("json");
    const [row] = await db
      .insert(tasksTable)
      .values({ ...input, user_id: userId })
      .returning();
    return c.json(row, 201);
  })

  // READ ONE — scoped by both id AND owner. 404 (not 403) so you don't leak that the row exists.
  .get("/:id", async (c) => {
    const userId = c.var.userId;
    const [row] = await db
      .select()
      .from(tasksTable)
      .where(and(eq(tasksTable.id, c.req.param("id")), eq(tasksTable.user_id, userId)));
    if (!row) return c.json({ error: "not_found" }, 404);
    return c.json(row);
  })

  // UPDATE — validated body, owner-scoped write.
  .patch("/:id", zValidator("json", updateTask), async (c) => {
    const userId = c.var.userId;
    const input = c.req.valid("json");
    const [row] = await db
      .update(tasksTable)
      .set({ ...input, updated_at: new Date() })
      .where(and(eq(tasksTable.id, c.req.param("id")), eq(tasksTable.user_id, userId)))
      .returning();
    if (!row) return c.json({ error: "not_found" }, 404);
    return c.json(row);
  })

  // DELETE — owner-scoped. Returns 204 whether or not it existed (idempotent), but only ever deletes yours.
  .delete("/:id", async (c) => {
    const userId = c.var.userId;
    await db
      .delete(tasksTable)
      .where(and(eq(tasksTable.id, c.req.param("id")), eq(tasksTable.user_id, userId)));
    return c.body(null, 204);
  });

// Mount it on your app:  app.route("/tasks", tasks)
