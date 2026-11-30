import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { leaveGroup } from "@/lib/leave";
import { useSession } from "@/lib/session";
import { color, radius } from "@/lib/theme";
import { ArrowRight, Board, ChevronDown, Feed, Group } from "./icons";
import { T } from "./ui";

const TABS = [
  { key: "feed", label: "Feed", path: "", Icon: Feed },
  { key: "leaderboard", label: "Leaderboard", path: "/leaderboard", Icon: Board },
  { key: "settings", label: "Group", path: "/settings", Icon: Group },
] as const;

type TabKey = (typeof TABS)[number]["key"];

/** Floating black pill tab bar; the active tab is a white pill with its label. */
export function TabBar({ groupId, active }: { groupId: string; active: TabKey }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[st.tabWrap, { bottom: Math.max(insets.bottom, 12) + 6 }]}>
      <View style={st.tabs}>
        {TABS.map(({ key, label, path, Icon }) => {
          const on = key === active;
          return (
            <Pressable
              key={key}
              accessibilityLabel={label}
              onPress={() => !on && router.replace(`/group/${groupId}${path}` as never)}
              style={[st.tab, on && { backgroundColor: color.card }]}
            >
              <Icon size={19} color={on ? color.text : color.tabMuted} />
              {on ? <T v="smallMedium">{label}</T> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Space to leave under scrolling content so the floating tab bar never covers it. */
export const TAB_CLEARANCE = 120;

/**
 * Group switcher pill. Opens SOHub's dropdown: a pale rounded panel of large links
 * where the pressed row turns white with an arrow.
 */
export function GroupHeader({ groupId, right }: { groupId: string; right?: ReactNode }) {
  const { me, token, refresh } = useSession();
  const [open, setOpen] = useState(false);
  const group = me?.groups.find((g) => g.id === groupId);
  const go = (href: string) => {
    setOpen(false);
    router.push(href as never);
  };

  return (
    <View style={{ zIndex: 20 }}>
      <View style={st.header}>
        <Pressable onPress={() => setOpen((o) => !o)} style={st.switch}>
          <T v="bodyMedium" numberOfLines={1} style={{ maxWidth: 220 }}>{group?.name ?? "Group"}</T>
          <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
            <ChevronDown size={16} color={color.text} />
          </View>
        </Pressable>
        {right}
      </View>
      {open ? <Pressable accessibilityLabel="Close menu" onPress={() => setOpen(false)} style={st.backdrop} /> : null}
      {open ? (
        <View style={st.menu}>
          {me?.groups.map((g) => (
            <MenuRow key={g.id} label={g.name} current={g.id === groupId} onPress={() => (g.id === groupId ? setOpen(false) : go(`/group/${g.id}`))} />
          ))}
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color.line, marginVertical: 6, marginHorizontal: 12 }} />
          <MenuRow label="Join a group" onPress={() => go("/join")} />
          <MenuRow label="Start a group" onPress={() => go("/create")} />
          {group && me ? (
            <MenuRow
              label="Leave this group"
              muted
              onPress={() => {
                setOpen(false);
                void leaveGroup({ groupId, groupName: group.name, userId: me.user.id, token, isAdmin: group.role === "admin", refresh });
              }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function MenuRow({ label, current, muted, onPress }: { label: string; current?: boolean; muted?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.row, pressed && { backgroundColor: color.card }]}>
      {({ pressed }) => (
        <>
          {pressed ? <ArrowRight size={16} color={color.text} /> : null}
          <T v="h3" color={current || muted ? color.muted : color.text} style={{ fontSize: muted ? 17 : 22, lineHeight: muted ? 24 : 28 }}>{label}</T>
        </>
      )}
    </Pressable>
  );
}

const st = StyleSheet.create({
  tabWrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  tabs: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: 300, height: 60, paddingHorizontal: 8, borderRadius: radius.pill, backgroundColor: color.text },
  tab: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.pill },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 52 },
  switch: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: color.card, paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill },
  backdrop: { position: "absolute", top: -200, left: -100, width: 3000, height: 4000 },
  menu: { position: "absolute", top: 56, left: 0, minWidth: 260, padding: 8, borderRadius: radius.md, backgroundColor: color.panel, shadowColor: "#0c1016", shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.sm },
});
