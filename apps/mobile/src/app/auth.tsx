import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { T } from "@/components/ui";
import { useSession } from "@/lib/session";
import { color } from "@/lib/theme";

/** Where sign-in lands: groupboost://auth on iOS, /auth on the web app. */
export default function Auth() {
  const { session, group } = useLocalSearchParams<{ session?: string; group?: string }>();
  const { setToken } = useSession();

  useEffect(() => {
    if (!session) {
      router.replace("/");
      return;
    }
    void setToken(session).then(() => router.replace(group ? `/group/${group}` : "/"));
  }, [session, group, setToken]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: color.bg }}>
      <ActivityIndicator color={color.muted} />
      <T v="small" muted>Signing you in</T>
    </View>
  );
}
