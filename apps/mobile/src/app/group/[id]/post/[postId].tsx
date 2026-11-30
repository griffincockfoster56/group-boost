import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ENGAGEMENT_ICON, Heart, Quote, Reply, Repost, XLogo } from "@/components/icons";
import { Avatar, Card, Header, IconButton, Notice, Pill, Screen, Section, Stat, T } from "@/components/ui";
import { api, type EngagementType, type PostDetail } from "@/lib/api";
import { duration, since, useNow } from "@/lib/format";
import { boostPost, DEMO_SAMPLE_POST, openPost } from "@/lib/open";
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

  if (!post) {
    return (
      <Screen>
        <Header title="Post activity" />
        {error ? <Notice tone="danger">{error}</Notice> : null}
      </Screen>
    );
  }

  const showed = post.members.filter((m) => m.firstResponseSec != null);
  const missing = post.members.filter((m) => m.firstResponseSec == null);
  const count = (t: EngagementType) => post.members.reduce((n, m) => n + m.engagements.filter((e) => e.type === t && !e.gone).length, 0);
  const mine = post.author?.userId === me?.user.id;
  const demo = !!me?.groups.find((g) => g.id === id)?.demo;
  const open = () => (demo ? openPost(DEMO_SAMPLE_POST.xPostId, DEMO_SAMPLE_POST.url) : openPost(post.xPostId, post.url));
  const boosted = post.members.some((m) => m.userId === me?.user.id && m.firstResponseSec != null);
  const boost = () =>
    boostPost({ demo, groupId: id, postId: post.id, xPostId: post.xPostId, url: post.url, token })
      .then(() => demo && load())
      .catch((e) => setError((e as Error).message));

  return (
    <Screen>
      <Header title="Post activity" right={<IconButton onPress={open}><XLogo size={15} color={color.text} /></IconButton>} />
      <Card style={{ flexDirection: "row", gap: 10 }}>
        <Avatar handle={post.author?.handle} />
        <View style={{ flex: 1, gap: 4 }}>
          <T v="bodyMedium">{post.author?.name ?? post.author?.handle} <T v="small" muted>@{post.author?.handle} · {since(post.postedAt, now)}</T></T>
          <T v="body" style={{ fontSize: 14, lineHeight: 20 }}>{post.text}</T>
        </View>
      </Card>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Stat value={String(count("like"))} label="Likes" Icon={Heart} />
        <Stat value={String(count("repost"))} label="Reposts" Icon={Repost} />
        <Stat value={String(count("reply"))} label="Replies" Icon={Reply} />
        <Stat value={String(count("quote"))} label="Quotes" Icon={Quote} />
      </View>
      {mine ? null : demo ? (
        <View style={{ gap: space.sm }}>
          <Pill variant="blue" label={boosted ? "Open the sample post on X" : "Boost and open X"} Icon={XLogo} onPress={boosted ? open : boost} />
          <T v="small" muted>{"Demo posts only exist in Group Boost, so this opens a real public post instead: Jack Dorsey's first tweet. In a real group it opens this exact post."}</T>
        </View>
      ) : (
        <Pill variant="blue" label="Open in X" Icon={XLogo} onPress={boost} />
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Section title="Engaged" aside={`${showed.length} of ${post.members.length}`}>
        {showed.length === 0 ? <T v="small" muted>Nobody yet.</T> : null}
        {showed.map((m, i) => (
          <View key={m.userId} style={st.row}>
            <Avatar handle={m.handle} />
            <T v="body" style={{ flex: 1 }} numberOfLines={1}>{m.name ?? `@${m.handle}`}</T>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {m.engagements.filter((e) => !e.gone).map((e, k) => {
                const Icon = ENGAGEMENT_ICON[e.type];
                return <Icon key={k} color={color.blue} />;
              })}
            </View>
            <T v="small" color={i === 0 ? color.blue : color.muted} style={{ fontVariant: ["tabular-nums"], minWidth: 54, textAlign: "right" }}>
              {duration(m.firstResponseSec)}
            </T>
          </View>
        ))}
      </Section>

      {missing.length ? (
        <Section title="Not yet" aside={String(missing.length)}>
          {missing.map((m) => (
            <View key={m.userId} style={st.row}>
              <Avatar handle={m.handle} dim />
              <T v="body" muted style={{ flex: 1 }} numberOfLines={1}>{m.userId === me?.user.id ? "You" : (m.name ?? `@${m.handle}`)}</T>
              <T v="small" muted>{post.tracking ? "Waiting" : "Missed"}</T>
            </View>
          ))}
        </Section>
      ) : null}

      <T v="tiny" muted style={{ lineHeight: 16 }}>
        Times for replies and quotes come from X. Likes and reposts have no timestamp, so their time is when Group Boost first saw them.
      </T>
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md, height: 54, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
});
