export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data: Record<string, string>;
};

export type PushResult = { to: string; ok: boolean; detail?: string; deviceGone?: boolean };

/**
 * Sends through Expo's push service, which forwards to APNs/FCM. Free; set
 * EXPO_ACCESS_TOKEN if "enhanced push security" is on for the Expo project.
 * PUSH_MODE=log prints instead of sending (local dev).
 */
export async function sendPush(messages: PushMessage[]): Promise<PushResult[]> {
  if (!messages.length) return [];
  if (process.env.PUSH_MODE === "log") {
    for (const m of messages) console.log(`[push] ${m.to.slice(0, 24)}… ${m.title}: ${m.body}`);
    return messages.map((m) => ({ to: m.to, ok: true, detail: "logged" }));
  }
  const results: PushResult[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json" };
    if (process.env.EXPO_ACCESS_TOKEN) headers.authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
    try {
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers,
        body: JSON.stringify(chunk.map((m) => ({ ...m, sound: "default", priority: "high", interruptionLevel: "time-sensitive" }))),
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
