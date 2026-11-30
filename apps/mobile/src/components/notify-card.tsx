import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { api } from "@/lib/api";
import { registerForPush, webPushState, type PushStatus } from "@/lib/push";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";
import { Bell } from "./icons";
import { UnblockSteps } from "./setup-guide";
import { Card, Notice, Pill, T } from "./ui";

/** Turns on web push from a tap. Shared by the feed card and the setup screen. */
export function useWebPush() {
  const { token } = useSession();
  const [state, setState] = useState(() => webPushState());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PushStatus | null>(null);

  // Already granted (e.g. a new session on the same phone): make sure this browser's subscription is registered.
  useEffect(() => {
    if (Platform.OS !== "web" || state !== "granted" || !token) return;
    registerForPush(token).catch(() => {});
  }, [state, token]);

  const enable = () => {
    if (!token) return;
    setBusy(true);
    registerForPush(token)
      .then((r) => (setResult(r), setState(webPushState())))
      .catch(() => setResult("unsupported"))
      .finally(() => setBusy(false));
  };
  return { state, busy, result, enable };
}

/**
 * Web app only. The iOS app asks right after sign-in instead. On iPhone, push
 * needs the app on the Home Screen first, and permission must follow a tap.
 */
export function NotifyCard() {
  const { state, busy, result, enable } = useWebPush();
  if (Platform.OS !== "web" || state === "unsupported" || (state === "granted" && result !== "denied")) return null;
  if (state === "denied" || result === "denied") {
    return (
      <Card>
        <UnblockSteps />
      </Card>
    );
  }
  const install = state === "needs-install";
  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <Bell size={18} color="#0c1016" />
        <T v="bodyMedium">Get notified the minute someone posts</T>
      </View>
      <T v="small" muted>
        {install
          ? "Takes 30 seconds: add Group Boost to your Home Screen, open it from there, then allow notifications."
          : "Allow notifications so you can boost while a post is fresh."}
      </T>
      <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
        {install ? (
          <Pill compact variant="blue" label="Show me how" onPress={() => router.push("/setup")} />
        ) : (
          <>
            <Pill compact variant="blue" label="Turn on notifications" busy={busy} onPress={enable} />
            <Pill compact variant="light" label="How it works" onPress={() => router.push("/setup")} />
          </>
        )}
      </View>
    </Card>
  );
}

/**
 * Sends a real push to every device this account has notifications on for, so
 * people can check it works without waiting for someone to post.
 */
export function TestPushButton() {
  const { token } = useSession();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; tone: "blue" | "danger" | "muted" } | null>(null);

  const run = async () => {
    if (!token) return setNote({ text: "Sign in or start the demo first, then try again.", tone: "muted" });
    const state = webPushState();
    if (state === "needs-install") return setNote({ text: "Open Group Boost from your Home Screen first (step 3), then test from there.", tone: "danger" });
    if (state === "denied") return setNote({ text: "Notifications are blocked. Turn them on in Settings, then Notifications, then Group Boost.", tone: "danger" });
    if (state === "default") return setNote({ text: "Tap Turn on notifications and Allow first, then test.", tone: "danger" });
    setBusy(true);
    setNote(null);
    try {
      // Make sure this device is registered (harmless if it already is).
      const reg = await registerForPush(token);
      if (reg === "denied") return setNote({ text: "Notifications are blocked. Turn them on in Settings, then Notifications, then Group Boost.", tone: "danger" });
      if (reg === "unsupported") return setNote({ text: "This browser can't receive notifications. Use the Home Screen app on iPhone.", tone: "danger" });
      const r = await api<{ devices: number; sent: number; failed: number; detail: string | null }>("/api/push/test", { token, method: "POST", body: {} });
      if (r.sent > 0) setNote({ text: `Sent to ${r.sent} ${r.sent === 1 ? "device" : "devices"}. It should arrive within a few seconds. If you don't see a banner, check Notification Center.`, tone: "blue" });
      else setNote({ text: `Couldn't deliver${r.detail ? `: ${r.detail}` : ""}. Try turning notifications off and on again.`, tone: "danger" });
    } catch (e) {
      setNote({ text: (e as Error).message, tone: "danger" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.sm }}>
      <Pill compact variant="light" label="Send a test notification" busy={busy} onPress={run} />
      {note ? <Notice tone={note.tone}>{note.text}</Notice> : null}
    </View>
  );
}
