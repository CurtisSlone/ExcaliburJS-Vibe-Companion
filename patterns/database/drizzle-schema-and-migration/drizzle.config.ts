// drizzle-kit config — tells the migration tool where your schema is and how to reach the DB.
// Idiom adapted from sxpress-api (ISC).

import type { Config } from "drizzle-kit";

export default {
  dialect: "postgresql",
  schema: "./src/schema.ts", // adjust to where schema.ts actually lives in your project
  out: "./drizzle", // generated migration .sql files land here
  dbCredentials: { url: process.env.DATABASE_URL! },
} satisfies Config;
