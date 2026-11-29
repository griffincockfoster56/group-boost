import webpush from "web-push";

export type PushMessage = {
  /** Expo push token, or a JSON Web Push subscription when platform is "web". */
  to: string;
  platform?: string | null;
  title: string;
  body: string;
  data: Record<string, string>;
};

export type PushResult = { to: string; ok: boolean; detail?: string; deviceGone?: boolean };

/** VAPID keys for Web Push (the installable web app). Generate with: npx web-push generate-vapid-keys */
export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}

let vapidReady = false;
function setupVapid(): boolean {
  if (vapidReady) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:hello@groupboost.app", pub, priv);
  vapidReady = true;
  return true;
}

async function sendWeb(messages: PushMessage[]): Promise<PushResult[]> {
  if (!setupVapid()) return messages.map((m) => ({ to: m.to, ok: false, detail: "VAPID keys not set" }));
  return Promise.all(
    messages.map(async (m): Promise<PushResult> => {
      try {
        await webpush.sendNotification(JSON.parse(m.to), JSON.stringify({ title: m.title, body: m.body, data: m.data }), { TTL: 3600, urgency: "high" });
        return { to: m.to, ok: true };
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        return { to: m.to, ok: false, detail: `web push ${status ?? String(err)}`, deviceGone: status === 404 || status === 410 };
      }
    }),
  );
}

/** Expo's push service forwards to APNs/FCM. Set EXPO_ACCESS_TOKEN if enhanced push security is on. */
async function sendExpo(messages: PushMessage[]): Promise<PushResult[]> {
  const results: PushResult[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json" };
    if (process.env.EXPO_ACCESS_TOKEN) headers.authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
    try {
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers,
        body: JSON.stringify(
          chunk.map((m) => ({ to: m.to, title: m.title, body: m.body, data: m.data, sound: "default", priority: "high", interruptionLevel: "time-sensitive" })),
        ),
      });
      const body = (await res.json()) as { data?: { status: string; message?: string; details?: { error?: string } }[] };
      chunk.forEach((m, j) => {
        const ticket = body.data?.[j];
        results.push({
          to: m.to,
          ok: ticket?.status === "ok",
          detail: ticket?.message ?? ticket?.details?.error,
          deviceGone: ticket?.details?.error === "DeviceNotRegistered",
        });
      });
    } catch (err) {
      chunk.forEach((m) => results.push({ to: m.to, ok: false, detail: String(err) }));
    }
  }
  return results;
}

/** Sends to every device type. PUSH_MODE=log prints instead of sending (local dev). */
export async function sendPush(messages: PushMessage[]): Promise<PushResult[]> {
  if (!messages.length) return [];
  if (process.env.PUSH_MODE === "log") {
    for (const m of messages) console.log(`[push:${m.platform ?? "expo"}] ${m.title}: ${m.body}`);
    return messages.map((m) => ({ to: m.to, ok: true, detail: "logged" }));
  }
  const web = messages.filter((m) => m.platform === "web");
  const native = messages.filter((m) => m.platform !== "web");
  const [a, b] = await Promise.all([sendWeb(web), sendExpo(native)]);
  return [...a, ...b];
}
