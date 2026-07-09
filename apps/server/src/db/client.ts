import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

/**
 * `db` is null when DATABASE_URL isn't set, so the app can still run locally
 * without Postgres — session routes degrade to explicit "unavailable" responses
 * rather than silently no-opping (the original app's Replit-KV fallback silently
 * pretended saves succeeded even when nothing was persisted).
 */
export const db = process.env.DATABASE_URL
  ? drizzle(new Pool({ connectionString: process.env.DATABASE_URL }), { schema })
  : null;
