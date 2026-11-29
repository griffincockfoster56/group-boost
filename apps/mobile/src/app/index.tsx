import { Redirect, router } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Pill, Rule, Screen, T } from "@/components/ui";
import { useSession } from "@/lib/session";
import { color, space } from "@/lib/theme";

export default function Home() {
  const { ready, me } = useSession();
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
        <T v="label" muted>@{me.user.handle}</T>
        <T v="display">Your groups</T>
        <View>
          {me.groups.map((g) => (
            <View key={g.id}>
              <Pressable onPress={() => router.push(`/group/${g.id}`)} style={{ paddingVertical: space.lg, flexDirection: "row", justifyContent: "space-between" }}>
                <T v="title">{g.name}</T>
                <T muted>{g.memberCount}</T>
              </Pressable>
              <Rule />
            </View>
          ))}
        </View>
        <Pill variant="ghost" label="Join another group" onPress={() => router.push("/join")} />
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: "flex-end", gap: space.xl }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
          <View style={{ width: 12, height: 12, backgroundColor: color.blue }} />
          <T v="label" muted>Group Boost</T>
        </View>
        <T v="display">Your group posts.{"\n"}You show up first.</T>
        <T muted>Get a push the moment anyone in your boost group posts on X. See who showed up, and how fast.</T>
        <View style={{ gap: space.md, marginTop: space.lg }}>
          <Pill label="Join with a code" onPress={() => router.push("/join")} />
          <Pill variant="ghost" label="Start a group" onPress={() => router.push("/create")} />
        </View>
      </View>
    </Screen>
  );
}
