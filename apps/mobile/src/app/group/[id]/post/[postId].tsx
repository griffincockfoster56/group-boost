import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { ArrowUpRight } from "@/components/icons";
import { Avatar, BackBar, Notice, Pill, Rule, Screen, Stat, T } from "@/components/ui";
import { api, type PostDetail } from "@/lib/api";
import { duration, since, useNow } from "@/lib/format";
import { openPost } from "@/lib/open";
import { useSession } from "@/lib/session";
import { color, space } from "@/lib/theme";

export default function Post() {
  const { id, postId } = useLocalSearchParams<{ id: string; postId: string }>();
  const { token, me } = useSession();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();

  const load = useCallback(() => {
    if (!token) return;
    api<PostDetail>(`/api/groups/${id}/posts/${postId}`, { token })
      .then((p) => (setPost(p), setError(null)))
      .catch((e) => setError(e.message));
  }, [id, postId, token]);

  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 10_000);
      return () => clearInterval(t);
    }, [load]),
  );

  if (!post) return <Screen><BackBar />{error ? <Notice tone="danger">{error}</Notice> : null}</Screen>;

  const showed = post.members.filter((m) => m.firstResponseSec != null);
  const missing = post.members.filter((m) => m.firstResponseSec == null);
  const fastest = showed[0]?.firstResponseSec ?? null;
  const mine = post.author?.userId === me?.user.id;

  return (
    <Screen onRefresh={load}>
      <BackBar title={`${since(post.postedAt, now)} ago`} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <Avatar handle={post.author?.handle} />
        <T v="label" style={{ fontWeight: "600" }}>@{post.author?.handle}</T>
      </View>
      <T>{post.text}</T>
      {mine ? null : <Pill variant="blue" label="Open in X" icon={<ArrowUpRight color="#fff" />} onPress={() => openPost(post.xPostId, post.url)} />}
      <View style={{ flexDirection: "row" }}>
        <Stat value={`${showed.length}/${post.members.length}`} label="boosted" accent />
        <Stat value={duration(fastest)} label="fastest" />
        <Stat value={post.tracking ? "Live" : "Final"} label="tracking" />
      </View>
      <View>
        <T v="label" muted>Showed up</T>
        {showed.map((m, i) => (
          <View key={m.userId}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md }}>
              <T v="label" muted style={{ width: 20 }}>{i + 1}</T>
              <Avatar handle={m.handle} size={28} />
              <View style={{ flex: 1 }}>
                <T v="label" style={{ fontWeight: "600" }}>@{m.handle}</T>
                <T v="label" muted>
                  {m.engagements.filter((e) => !e.gone).map((e) => `${e.type} ${e.exact ? "" : "~"}${duration(e.latencySec)}`).join("  ·  ")}
                </T>
              </View>
              <T v="label" style={{ color: i === 0 ? color.blue : color.text, fontVariant: ["tabular-nums"] }}>{duration(m.firstResponseSec)}</T>
            </View>
            <Rule />
          </View>
        ))}
      </View>
      {missing.length ? (
        <View style={{ gap: space.sm }}>
          <T v="label" muted>Not yet</T>
          <T>{missing.map((m) => `@${m.handle}`).join("   ")}</T>
        </View>
      ) : null}
      <T v="label" style={{ color: color.faint }}>
        ~ X doesn't timestamp likes or reposts; their time is estimated from when Group Boost first saw them.
      </T>
    </Screen>
  );
}
