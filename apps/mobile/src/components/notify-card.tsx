import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { registerForPush, webPushState, type PushStatus } from "@/lib/push";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";
import { Bell } from "./icons";
import { Card, Pill, T } from "./ui";

/**
 * Web app only: push needs a tap to ask permission, and on iPhone the app must
 * be on the Home Screen first. The iOS app asks right after sign-in instead.
 */
export function NotifyCard() {
  const { token } = useSession();
  const [state, setState] = useState(() => webPushState());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PushStatus | null>(null);
  // Already granted (e.g. a new session on the same phone): make sure this browser's subscription is registered.
  useEffect(() => {
    if (Platform.OS !== "web" || state !== "granted" || !token) return;
    registerForPush(token).catch(() => {});
  }, [state, token]);

  if (Platform.OS !== "web" || state === "unsupported" || (state === "granted" && result !== "denied")) return null;

  if (state === "needs-install") {
    return (
      <Card>
        <T v="bodyMedium">Add Group Boost to your Home Screen</T>
        <T v="small" muted>
          To get a notification the moment someone posts: tap Share in Safari, then Add to Home Screen, then open Group Boost from there.
        </T>
      </Card>
    );
  }

  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <Bell size={18} color="#0c1016" />
        <T v="bodyMedium">Get notified the minute someone posts</T>
      </View>
      {state === "denied" || result === "denied" ? (
        <T v="small" muted>Notifications are blocked. Turn them on for Group Boost in Settings, then come back.</T>
      ) : (
        <Pill
          compact
          variant="blue"
          label="Turn on notifications"
          busy={busy}
          onPress={() => {
            if (!token) return;
            setBusy(true);
            registerForPush(token)
              .then((r) => (setResult(r), setState(webPushState())))
              .catch(() => setResult("unsupported"))
              .finally(() => setBusy(false));
          }}
        />
      )}
    </Card>
  );
}
