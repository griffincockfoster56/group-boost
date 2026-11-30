import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { registerForPush, webPushState, type PushStatus } from "@/lib/push";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";
import { Bell } from "./icons";
import { UnblockSteps } from "./setup-guide";
import { Card, Pill, T } from "./ui";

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
