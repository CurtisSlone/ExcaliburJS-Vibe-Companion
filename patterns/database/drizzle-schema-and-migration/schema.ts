// Pattern — a Drizzle schema for the worked example (users + tasks), with real idioms.
// Idioms adapted from sxpress-api (ISC) — see the fuller multi-tenant
// example in reference/saas-backend-express/src/schema.ts. Drizzle is framework-agnostic: this same file
// works whether your API is Hono, Express, anything.
// What to learn here:
//   • uuid PK generated in the DB (`defaultRandom`)            • owner FK with onDelete cascade
//   • timestamptz columns with DB defaults                     • an index on the column you filter by
//   • a string enum column                                     • Zod schemas DERIVED from the table (drizzle-zod)
//   • types INFERRED from the table (one source of truth)

import { relations } from "drizzle-orm";
import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { boolean, date, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

// ---- users -----------------------------------------------------------------
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").unique().notNull(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(), // NEVER send this to the client; never log it
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---- tasks -----------------------------------------------------------------
export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // the owner. cascade so a user's tasks go when the user does.
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    completed: boolean("completed").default(false).notNull(),
    priority: text("priority", { enum: ["low", "medium", "high"] }).default("medium").notNull(),
    dueDate: date("due_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    // every task query filters by owner — index it.
    userIdIdx: index("tasks_user_id_idx").on(table.userId),
  }),
);

// ---- relations (lets you query `db.query.users.findMany({ with: { tasks: true } })`) ----
export const usersRelations = relations(users, ({ many }) => ({ tasks: many(tasks) }));
export const tasksRelations = relations(tasks, ({ one }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
}));

// ---- Zod validation derived from the table (no second source of truth) -----
export const insertTaskSchema = createInsertSchema(tasks);
export const selectTaskSchema = createSelectSchema(tasks);

// ---- types inferred from the table -----------------------------------------
export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;
export type Task = InferSelectModel<typeof tasks>;
export type NewTask = InferInsertModel<typeof tasks>;
