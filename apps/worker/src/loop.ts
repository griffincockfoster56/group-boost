/**
 * Production poller as a long-running process (ECS/Fargate, Fly, a VM).
 * Talks to Postgres directly via DATABASE_URL. Safe to run more than one copy:
 * groups are claimed with a lease, so two pollers never work the same group.
 */
import { getDb, runTick } from "@group-boost/core";

const every = Number(process.env.TICK_EVERY_MS ?? 5000);
const db = await getDb();
let stopping = false;
process.on("SIGTERM", () => (stopping = true));
process.on("SIGINT", () => (stopping = true));

while (!stopping) {
  const started = Date.now();
  try {
    const r = await runTick(db);
    if (r.newPosts || r.newEngagements || r.errors.length) console.log(new Date().toISOString(), JSON.stringify(r));
  } catch (err) {
    console.error("tick failed", err);
  }
  await new Promise((res) => setTimeout(res, Math.max(0, every - (Date.now() - started))));
}
process.exit(0);
