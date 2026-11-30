import { router } from "expo-router";
import { Platform } from "react-native";
import { TestPushButton, useWebPush } from "@/components/notify-card";
import { SetupGuide, UnblockSteps } from "@/components/setup-guide";
import { Card, Header, Pill, Screen, T } from "@/components/ui";

/** Step-by-step: add the web app to the Home Screen and turn on notifications. */
export default function Setup() {
  const { state, busy, result, enable } = useWebPush();
  const installed = Platform.OS !== "web" || state !== "needs-install";
  const granted = state === "granted" && result !== "denied";

  let action = null;
  if (granted || result === "registered") {
    action = (
      <Card>
        <T v="bodyMedium">{"You're all set"}</T>
        <T v="small" muted>{"Notifications are on. You'll hear about every post in your group."}</T>
        <Pill compact label="Back to the feed" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </Card>
    );
  } else if (state === "denied" || result === "denied") {
    action = (
      <Card>
        <UnblockSteps />
      </Card>
    );
  } else if (installed) {
    action = <Pill variant="blue" label="Turn on notifications" busy={busy} onPress={enable} />;
  }

  return (
    <Screen>
      <Header title="Get notifications" />
      <T v="title">{installed ? "One last step" : "Four quick steps"}</T>
      <T muted>
        {installed
          ? "Group Boost is on your Home Screen. Turn on notifications and you'll get a ping the minute someone posts."
          : "iPhone only sends notifications to web apps on your Home Screen. Here's how to add Group Boost."}
      </T>
      <SetupGuide
        installed={installed}
        action={
          <>
            {action}
            <Card>
              <T v="bodyMedium">Check that it works</T>
              <T v="small" muted>Sends a notification to this phone right now.</T>
              <TestPushButton />
            </Card>
          </>
        }
      />
    </Screen>
  );
}
