// The Drizzle database client — import `db` anywhere you need to query.
// Idiom adapted from sxpress-api (ISC). Uses a connection Pool (right for a server) and reads
// DATABASE_URL from the environment (matches the scaffold's .env.example).

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Pass the schema so you get typed relational queries: db.query.tasks.findMany(...)
export const db = drizzle(pool, { schema });

// Usage:
//   import { db } from "./db";
//   import { tasks } from "./schema";
//   const rows = await db.select().from(tasks);
