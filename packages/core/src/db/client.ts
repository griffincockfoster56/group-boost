import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

// Kept on globalThis so Next's dev hot reload doesn't open the PGlite directory twice.
const g = globalThis as { __groupBoostDb?: Promise<Db> };

/** Finds packages/core/migrations from wherever the process was started (Next, worker, tests). */
function migrationsDir(): string {
  if (process.env.GROUP_BOOST_MIGRATIONS_DIR) return process.env.GROUP_BOOST_MIGRATIONS_DIR;
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    for (const candidate of [path.join(dir, "packages/core/migrations"), path.join(dir, "migrations")]) {
      if (existsSync(path.join(candidate, "meta/_journal.json"))) return candidate;
    }
    dir = path.dirname(dir);
  }
  throw new Error("Could not find packages/core/migrations. Set GROUP_BOOST_MIGRATIONS_DIR.");
}

/**
 * Postgres via DATABASE_URL in production (Neon, RDS, anything).
 * Without it, an embedded PGlite database in .data/ so local dev needs no setup.
 * PGlite is single-process: run the poller through the API (`pnpm dev:ticker`), not a second process.
 */
export function getDb(): Promise<Db> {
  g.__groupBoostDb ??= (async () => {
    const url = process.env.DATABASE_URL;
    if (url) {
      const { default: postgres } = await import("postgres");
      const { drizzle } = await import("drizzle-orm/postgres-js");
      const client = postgres(url, { max: Number(process.env.DATABASE_POOL_MAX ?? 5), prepare: false });
      const db = drizzle(client, { schema });
      if (process.env.MIGRATE_ON_START === "1") {
        const { migrate } = await import("drizzle-orm/postgres-js/migrator");
        await migrate(db, { migrationsFolder: migrationsDir() });
      }
      return db as unknown as Db;
    }
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dataDir = process.env.PGLITE_DIR ?? (process.env.NODE_ENV === "test" ? undefined : path.join(path.dirname(migrationsDir()), "../../.data/pglite"));
    if (dataDir) mkdirSync(dataDir, { recursive: true });
    const client = new PGlite(dataDir);
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: migrationsDir() });
    return db as unknown as Db;
  })();
  g.__groupBoostDb.catch(() => (g.__groupBoostDb = undefined));
  return g.__groupBoostDb;
}

/** For tests: a fresh in-memory database. */
export async function createMemoryDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: migrationsDir() });
  return db as unknown as Db;
}

export { schema };
