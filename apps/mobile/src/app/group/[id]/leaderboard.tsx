import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { TAB_CLEARANCE, TabBar } from "@/components/group-nav";
import { Avatar, Header, Notice, Screen, Seg, T } from "@/components/ui";
import { api, type Leaderboard as LB } from "@/lib/api";
import { duration, percent } from "@/lib/format";
import { useSession } from "@/lib/session";
import { color, radius, space } from "@/lib/theme";

const WINDOWS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 365, label: "All time" },
];

const ordinal = (n: number) => {
  const suffix = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${suffix[(v - 20) % 10] ?? suffix[v] ?? suffix[0]}`;
};

export default function Leaderboard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, me } = useSession();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<LB | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      api<LB>(`/api/groups/${id}/leaderboard?days=${days}`, { token })
        .then((d) => (setData(d), setError(null)))
        .catch((e) => setError(e.message));
    }, [id, token, days]),
  );

  const mine = data?.rows.find((r) => r.userId === me?.user.id);

  return (
    <Screen bottomInset={TAB_CLEARANCE} footer={<TabBar groupId={id} active="leaderboard" />}>
      <Header title="Leaderboard" back={false} />
      <Seg options={WINDOWS} value={days} onChange={setDays} />
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {mine ? (
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <Tile label="Your rank" value={ordinal(mine.rank)} />
          <Tile label="Showed up" value={mine.eligiblePosts ? percent(mine.participation) : "—"} />
          <Tile label="Median time" value={duration(mine.medianResponseSec)} />
        </View>
      ) : null}
      <View>
        <View style={[st.row, { height: 28, borderBottomColor: color.line }]}>
          <T v="tiny" muted style={{ flex: 1 }}>Member</T>
          <T v="tiny" muted style={st.num}>Score</T>
          <T v="tiny" muted style={[st.num, { width: 64 }]}>Showed up</T>
          <T v="tiny" muted style={st.num}>Median</T>
        </View>
        {data?.rows.map((r) => {
          const isMe = r.userId === me?.user.id;
          return (
            <View key={r.userId} style={[st.row, isMe && st.me]}>
              <T v="small" muted style={{ width: 18, fontVariant: ["tabular-nums"] }}>{r.rank}</T>
              <Avatar handle={r.handle} size={28} />
              <T v="small" color={isMe ? color.blue : color.text} numberOfLines={1} style={{ flex: 1 }}>{isMe ? "You" : (r.name ?? `@${r.handle}`)}</T>
              <T v="smallMedium" style={st.num}>{r.score.toFixed(1)}</T>
              <T v="small" style={[st.num, { width: 64 }]}>{r.eligiblePosts ? percent(r.participation) : "—"}</T>
              <T v="small" style={st.num}>{duration(r.medianResponseSec)}</T>
            </View>
          );
        })}
      </View>
      <T v="tiny" muted style={{ lineHeight: 16 }}>
        {data ? `${data.posts} ${data.posts === 1 ? "post" : "posts"} in this window. ` : ""}Score counts likes 1, reposts 2, replies and quotes 3, up to double
        within the first hour, times the share of posts you showed up for.
      </T>
    </Screen>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 4, padding: space.md, borderRadius: radius.md, backgroundColor: color.card }}>
      <T v="tiny" muted>{label}</T>
      <T v="number" style={{ fontSize: 20 }}>{value}</T>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, height: 50, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.rule },
  me: { backgroundColor: color.card, borderRadius: radius.pill, borderBottomWidth: 0, marginHorizontal: -6, paddingHorizontal: 6, marginVertical: 4 },
  num: { width: 52, textAlign: "right", fontVariant: ["tabular-nums"] },
});
