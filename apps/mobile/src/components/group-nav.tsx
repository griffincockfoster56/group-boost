import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSession } from "@/lib/session";
import { color, radius, space } from "@/lib/theme";
import { T } from "./ui";

const TABS = [
  { key: "feed", label: "Feed", path: "" },
  { key: "leaderboard", label: "Leaderboard", path: "/leaderboard" },
  { key: "settings", label: "Group", path: "/settings" },
] as const;

export function GroupNav({ groupId, active }: { groupId: string; active: (typeof TABS)[number]["key"] }) {
  const { me } = useSession();
  const group = me?.groups.find((g) => g.id === groupId);
  const others = (me?.groups.length ?? 0) > 1;
  return (
    <View style={{ gap: space.lg }}>
      <Pressable disabled={!others} onPress={() => router.replace("/")} style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <View style={{ width: 10, height: 10, backgroundColor: color.blue }} />
        <T v="label" muted>{group ? `${group.name} · ${group.memberCount} members` : "Group"}</T>
      </Pressable>
      <View style={st.row}>
        {TABS.map((t) => {
          const on = t.key === active;
          return (
            <Pressable
              key={t.key}
              onPress={() => !on && router.replace(`/group/${groupId}${t.path}` as never)}
              style={[st.tab, on && { backgroundColor: color.text }]}
            >
              <T v="label" style={{ color: on ? color.bg : color.muted, fontWeight: "600" }}>{t.label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", borderWidth: 1, borderColor: color.line, borderRadius: radius.pill, padding: 4, gap: 4 },
  tab: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
