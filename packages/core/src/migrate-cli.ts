/** Applies database migrations to DATABASE_URL. Usage: DATABASE_URL=... pnpm --filter @group-boost/core migrate */
import { getDb } from "./db/client";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
process.env.MIGRATE_ON_START = "1";
await getDb();
console.log("Migrations applied.");
process.exit(0);
