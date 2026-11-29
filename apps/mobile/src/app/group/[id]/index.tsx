import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GroupNav } from "@/components/group-nav";
import { ArrowUpRight } from "@/components/icons";
import { Avatar, Notice, Rule, Screen, T } from "@/components/ui";
import { api, type FeedPost } from "@/lib/api";
import { since, useNow } from "@/lib/format";
import { openPost } from "@/lib/open";
import { useSession } from "@/lib/session";
import { color, radius, space } from "@/lib/theme";

function BoostButton({ post }: { post: FeedPost }) {
  const done = post.myEngagement.length > 0;
  return (
    <Pressable
      onPress={() => openPost(post.xPostId, post.url)}
      style={({ pressed }) => [st.boost, done ? st.boostDone : st.boostTodo, pressed && { opacity: 0.8 }]}
    >
      <T v="label" style={{ color: done ? color.muted : color.onBlue, fontWeight: "600" }}>{done ? post.myEngagement.join(" · ") : "Boost"}</T>
      <ArrowUpRight size={14} color={done ? color.muted : color.onBlue} />
    </Pressable>
  );
}

export default function Feed() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useSession();
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();

  const load = useCallback(() => {
    if (!token) return;
    api<{ posts: FeedPost[] }>(`/api/groups/${id}/feed`, { token })
      .then((r) => (setPosts(r.posts), setError(null)))
      .catch((e) => setError(e.message));
  }, [id, token]);

  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 10_000);
      return () => clearInterval(t);
    }, [load]),
  );

  const waiting = posts?.filter((p) => !p.mine && p.myEngagement.length === 0) ?? [];

  return (
    <Screen onRefresh={load}>
      <GroupNav groupId={id} active="feed" />
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: space.md }}>
        <T v="display" style={waiting.length ? { color: color.blue } : undefined}>{waiting.length}</T>
        <T muted>{waiting.length === 1 ? "post waiting on you" : "posts waiting on you"}</T>
      </View>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {posts && posts.length === 0 ? <T muted>No posts yet. When anyone in the group posts on X, it shows up here and you get a notification.</T> : null}
      <View>
        {posts?.map((p) => (
          <View key={p.id}>
            <Pressable onPress={() => router.push(`/group/${id}/post/${p.id}`)} style={st.item}>
              <View style={st.head}>
                <Avatar handle={p.author?.handle} size={32} highlight={!p.mine && p.myEngagement.length === 0} />
                <View style={{ flex: 1 }}>
                  <T v="label" style={{ fontWeight: "600" }}>@{p.author?.handle}{p.mine ? "  (you)" : ""}</T>
                  <T v="label" muted>{since(p.postedAt, now)} ago</T>
                </View>
                {p.mine ? null : <BoostButton post={p} />}
              </View>
              <T numberOfLines={3}>{p.text}</T>
              <View style={st.meter}>
                <View style={[st.meterFill, { width: `${p.eligible ? (p.boosters / p.eligible) * 100 : 0}%` }]} />
              </View>
              <T v="label" muted>{p.boosters} of {p.eligible} boosted</T>
            </Pressable>
            <Rule />
          </View>
        ))}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  item: { paddingVertical: space.lg, gap: space.md },
  head: { flexDirection: "row", alignItems: "center", gap: space.md },
  boost: { flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: space.lg, borderRadius: radius.pill },
  boostTodo: { backgroundColor: color.blue },
  boostDone: { borderWidth: 1, borderColor: color.line },
  meter: { height: 2, backgroundColor: color.line },
  meterFill: { height: 2, backgroundColor: color.blue },
});
