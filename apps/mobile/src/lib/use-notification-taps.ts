import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";
import { openPost } from "./open";

/** Tapping a "just posted" notification opens the post in X straight away, then shows it in the app. */
export function useNotificationTaps() {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const data = last?.notification.request.content.data as { groupId?: string; postId?: string; xPostId?: string; url?: string } | undefined;
    if (!data?.groupId || !data.postId) return;
    router.push(`/group/${data.groupId}/post/${data.postId}`);
    if (data.xPostId && data.url) void openPost(data.xPostId, data.url);
  }, [last]);
}
