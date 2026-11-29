import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { GroupNav } from "@/components/group-nav";
import { Avatar, Notice, Rule, Screen, T } from "@/components/ui";
import { api, type Leaderboard as LB } from "@/lib/api";
import { duration, percent } from "@/lib/format";
import { useSession } from "@/lib/session";
import { color, radius, space } from "@/lib/theme";

const WINDOWS = [7, 30, 90];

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

  return (
    <Screen>
      <GroupNav groupId={id} active="leaderboard" />
      <View style={{ flexDirection: "row", gap: space.sm }}>
        {WINDOWS.map((d) => (
          <Pressable key={d} onPress={() => setDays(d)} style={{ paddingHorizontal: space.md, height: 30, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: d === days ? color.text : color.line }}>
            <T v="label" style={{ color: d === days ? color.text : color.muted }}>{d} days</T>
          </Pressable>
        ))}
      </View>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <T v="label" muted>{data ? `${data.posts} ${data.posts === 1 ? "post" : "posts"} in the last ${data.days} days` : " "}</T>
      <View>
        {data?.rows.map((r) => {
          const isMe = r.userId === me?.user.id;
          return (
            <View key={r.userId}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.lg }}>
                <T v="title" style={{ width: 36, color: r.rank === 1 ? color.blue : color.text, fontVariant: ["tabular-nums"] }}>{r.rank}</T>
                <Avatar handle={r.handle} size={32} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="label" style={{ fontWeight: "600" }}>@{r.handle}{isMe ? "  (you)" : ""}</T>
                  <T v="label" muted>
                    {r.eligiblePosts ? `${percent(r.participation)} of posts · median ${duration(r.medianResponseSec)}` : "No posts to boost yet"}
                  </T>
                  <T v="label" style={{ color: color.faint }}>
                    {r.counts.like} likes · {r.counts.repost} reposts · {r.counts.reply} replies · {r.counts.quote} quotes
                  </T>
                </View>
                <T v="title" style={{ fontVariant: ["tabular-nums"] }}>{r.score.toFixed(1)}</T>
              </View>
              <Rule />
            </View>
          );
        })}
      </View>
      <T v="label" style={{ color: color.faint }}>
        Score = points × participation. Points: like 1, repost 2, reply 3, quote 3, up to double for engaging within the first hour.
      </T>
    </Screen>
  );
}
