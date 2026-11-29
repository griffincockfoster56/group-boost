import { Redirect, router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { ArrowRight, Bolt } from "@/components/icons";
import { Card, Giant, Notice, Pill, Screen, T } from "@/components/ui";
import { api } from "@/lib/api";
import { signInWithX } from "@/lib/signin";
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

/** Demo group on the fake X: five simulated members post and boost so you can try everything. */
function useDemo() {
  const { setToken } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const { setupToken } = await api<{ setupToken: string }>("/api/demo", { method: "POST", body: {} });
      const res = await signInWithX({ setup: setupToken });
      if (res) {
        await setToken(res.session);
        router.replace(`/group/${res.groupId}`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { start, busy, error };
}

export default function Home() {
  const { ready, me } = useSession();
  const demo = useDemo();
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
                  <T v="small" muted>{g.memberCount} members{g.role === "admin" ? " · admin" : ""}</T>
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
    <Screen scroll={false} bottomInset={48}>
      <Giant />
      <View style={{ marginTop: 170 }}><Brand /></View>
      <View style={{ flex: 1 }} />
      <View style={{ gap: 18 }}>
        <T v="hero">Boost each other, the minute it posts.</T>
        <T muted style={{ fontSize: 16, lineHeight: 23 }}>
          Get a ping when anyone in your group posts on X. Like, reply, repost. Your group sees who showed up and how fast.
        </T>
        <View style={{ gap: space.sm, marginTop: space.sm }}>
          <Pill variant="blue" label="Join with a code" onPress={() => router.push("/join")} />
          <Pill variant="light" label="Start a group" onPress={() => router.push("/create")} />
          <Pill variant="light" compact label="Try a demo group" busy={demo.busy} onPress={demo.start} />
        </View>
        {demo.error ? <Notice tone="danger">{demo.error}</Notice> : null}
        <T v="tiny" muted style={{ fontSize: 12, lineHeight: 18 }}>
          Group Boost reads your posts and who engaged with them. It never posts, likes or replies for you.
        </T>
      </View>
    </Screen>
  );
}
