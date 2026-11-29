import { getDb, runTick, type TickReport } from "@group-boost/core";

export const maxDuration = 60;

/**
 * Runs the poller. Called by the AWS worker, a dev ticker, or Vercel Cron (once a minute).
 * With ?loop=55 it keeps polling every few seconds for that many seconds, so a
 * once-a-minute cron still gives sub-minute detection.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!secret && process.env.NODE_ENV === "production") return new Response("CRON_SECRET not set", { status: 500 });
  const db = await getDb();
  const loopSec = Math.min(55, Number(new URL(req.url).searchParams.get("loop") ?? 0));
  const stepMs = Number(process.env.TICK_STEP_MS ?? 5000);
  const deadline = Date.now() + loopSec * 1000;
  const reports: TickReport[] = [];
  do {
    const started = Date.now();
    reports.push(await runTick(db));
    if (Date.now() + stepMs > deadline) break;
    await new Promise((r) => setTimeout(r, Math.max(0, stepMs - (Date.now() - started))));
  } while (true);
  return Response.json({ ticks: reports.length, reports });
}
