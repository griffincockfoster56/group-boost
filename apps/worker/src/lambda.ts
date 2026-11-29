/**
 * AWS Lambda handler. Invoke once a minute with EventBridge Scheduler and set the
 * function timeout to 70s; each invocation polls every TICK_EVERY_MS for ~55s,
 * which gives 5–10 second detection without an always-on server.
 */
import { getDb, runTick, type TickReport } from "@group-boost/core";

export async function handler(): Promise<{ ticks: number; newPosts: number; errors: string[] }> {
  const every = Number(process.env.TICK_EVERY_MS ?? 5000);
  const runForMs = Number(process.env.RUN_FOR_MS ?? 55_000);
  const db = await getDb();
  const deadline = Date.now() + runForMs;
  const reports: TickReport[] = [];
  while (Date.now() < deadline) {
    const started = Date.now();
    reports.push(await runTick(db));
    const wait = every - (Date.now() - started);
    if (Date.now() + wait >= deadline) break;
    await new Promise((r) => setTimeout(r, Math.max(0, wait)));
  }
  return {
    ticks: reports.length,
    newPosts: reports.reduce((n, r) => n + r.newPosts, 0),
    errors: reports.flatMap((r) => r.errors),
  };
}
