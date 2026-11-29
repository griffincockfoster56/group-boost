import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { openPost } from "@/lib/open";
import { SessionProvider } from "@/lib/session";
import { color } from "@/lib/theme";

/** Tapping a "just posted" notification opens the post in X straight away, then shows it in the app. */
function useNotificationTaps() {
  const last = Platform.OS === "web" ? null : Notifications.useLastNotificationResponse();
  useEffect(() => {
    const data = last?.notification.request.content.data as { groupId?: string; postId?: string; xPostId?: string; url?: string } | undefined;
    if (!data?.groupId || !data.postId) return;
    router.push(`/group/${data.groupId}/post/${data.postId}`);
    if (data.xPostId && data.url) void openPost(data.xPostId, data.url);
  }, [last]);
}

export default function RootLayout() {
  useNotificationTaps();
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: "fade" }} />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
