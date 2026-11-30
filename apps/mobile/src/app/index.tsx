import { Redirect, router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, useWindowDimensions, View } from "react-native";
import { ArrowRight, Bolt, ChevronDown } from "@/components/icons";
import { Card, Giant, Notice, Pill, Screen, T } from "@/components/ui";
import { Footer } from "@/components/footer";
import { Walkthrough } from "@/components/walkthrough";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { color, space } from "@/lib/theme";

function Brand() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: color.text, alignItems: "center", justifyContent: "center" }}>
        <Bolt size={16} color={color.blue} />
      </View>
      <T v="h3">Group Boost</T>
    </View>
  );
}

/** One tap: a demo group with five simulated members, and a demo account picked for you. */
function useDemo() {
  const { setToken } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ sessionToken: string; groupId: string }>("/api/demo", { method: "POST", body: {} });
      await setToken(res.sessionToken);
      router.replace(`/group/${res.groupId}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { start, busy, error };
}

function Actions({ demo }: { demo: ReturnType<typeof useDemo> }) {
  return (
    <View style={{ gap: space.sm }}>
      <Pill variant="blue" label="Join with a code" onPress={() => router.push("/join")} />
      <Pill variant="light" label="Start a group" onPress={() => router.push("/create")} />
      <Pill variant="light" compact label="Try a demo group" busy={demo.busy} onPress={demo.start} />
      {demo.error ? <Notice tone="danger">{demo.error}</Notice> : null}
    </View>
  );
}

export default function Home() {
  const { ready, me } = useSession();
  const demo = useDemo();
  const { height } = useWindowDimensions();

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={color.muted} />
      </View>
    );
  }
  if (me?.groups.length === 1) return <Redirect href={`/group/${me.groups[0].id}`} />;

  if (me && me.groups.length > 1) {
    return (
      <Screen>
        <View style={{ height: 52, justifyContent: "center" }}><Brand /></View>
        <T v="hero">Your groups</T>
        <View style={{ gap: space.md }}>
          {me.groups.map((g) => (
            <Pressable key={g.id} onPress={() => router.push(`/group/${g.id}`)}>
              <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ gap: 2 }}>
                  <T v="h3">{g.name}</T>
                  <T v="small" muted>{g.memberCount} members{g.role === "admin" ? " · admin" : ""}{g.demo ? " · demo" : ""}</T>
                </View>
                <ArrowRight color={color.text} />
              </Card>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
          <Pill variant="light" compact label="Join a group" onPress={() => router.push("/join")} />
          <Pill variant="light" compact label="Start a group" onPress={() => router.push("/create")} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen bottomInset={64}>
      {/* Hero fills the first screen; the tour starts below the fold. */}
      <View style={{ minHeight: Math.max(height - 60, 640), paddingBottom: space.lg }}>
        <Giant />
        <View style={{ marginTop: 170 }}><Brand /></View>
        <View style={{ flex: 1 }} />
        <View style={{ gap: 18 }}>
          <T v="hero">Boost each other, the minute it posts.</T>
          <T muted style={{ fontSize: 16, lineHeight: 23 }}>
            Get a ping when anyone in your group posts on X. Like, reply, repost. Your group sees who showed up and how fast.
          </T>
          <Actions demo={demo} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: space.sm }}>
            <T v="small" muted>Scroll to see how it works</T>
            <ChevronDown size={16} color={color.muted} />
          </View>
        </View>
      </View>

      <Walkthrough />

      <View style={{ gap: space.lg, marginTop: space.xxl }}>
        <T v="hero">Try it now.</T>
        <T muted>The demo group has five simulated members who post and boost on their own. No X account needed.</T>
        <Actions demo={demo} />
        <T v="tiny" muted style={{ fontSize: 12, lineHeight: 18 }}>
          Group Boost reads your posts and who engaged with them. It never posts, likes or replies for you.
        </T>
      </View>

      <Footer />
    </Screen>
  );
}
