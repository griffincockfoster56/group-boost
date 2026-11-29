/**
 * Local dev: calls the API's tick endpoint every few seconds. Keeps a single
 * process (the Next dev server) owning the embedded PGlite database.
 *   API_URL=http://localhost:3000 TICK_EVERY_MS=5000 pnpm dev:ticker
 */
const api = process.env.API_URL ?? "http://localhost:3000";
const every = Number(process.env.TICK_EVERY_MS ?? 5000);
const headers: Record<string, string> = process.env.CRON_SECRET ? { authorization: `Bearer ${process.env.CRON_SECRET}` } : {};

console.log(`ticking ${api}/api/cron/tick every ${every}ms`);
for (;;) {
  const started = Date.now();
  try {
    const res = await fetch(`${api}/api/cron/tick`, { headers });
    const body = (await res.json()) as { reports?: { groups: number; newPosts: number; newEngagements: number; errors: string[] }[] };
    for (const r of body.reports ?? []) {
      if (r.newPosts || r.newEngagements || r.errors.length) console.log(new Date().toISOString(), JSON.stringify(r));
    }
  } catch (err) {
    console.warn("tick failed:", String(err));
  }
  await new Promise((r) => setTimeout(r, Math.max(0, every - (Date.now() - started))));
}

export {};
