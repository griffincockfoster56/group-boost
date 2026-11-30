import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { GroupHeader, TAB_CLEARANCE, TabBar } from "@/components/group-nav";
import { NotifyCard } from "@/components/notify-card";
import { Bell, Check } from "@/components/icons";
import { Avatar, Card, Dots, IconButton, Notice, Pill, Screen, T } from "@/components/ui";
import { api, type FeedPost } from "@/lib/api";
import { since, useNow } from "@/lib/format";
import { boostPost } from "@/lib/open";
import { registerForPush } from "@/lib/push";
import { useSession } from "@/lib/session";
import { color, space } from "@/lib/theme";

const VERB = { like: "liked", repost: "reposted", reply: "replied", quote: "quoted" } as const;

function clock(iso: string, now: number) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  return s < 3600 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : since(iso, now);
}

function Post({ post, groupId, now, onBoost }: { post: FeedPost; groupId: string; now: number; onBoost: (p: FeedPost) => void }) {
  const todo = !post.mine && post.myEngagement.length === 0;
  return (
    <Pressable onPress={() => router.push(`/group/${groupId}/post/${post.id}`)}>
      <Card highlight={todo}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Avatar handle={post.author?.handle} />
          <View style={{ flex: 1 }}>
            <T v="bodyMedium" numberOfLines={1}>{post.author?.name ?? post.author?.handle}{post.mine ? " (you)" : ""}</T>
            <T v="small" muted>@{post.author?.handle} · {since(post.postedAt, now)}</T>
          </View>
        </View>
        <T v="body" numberOfLines={4} style={{ fontSize: 14, lineHeight: 20 }}>{post.text}</T>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Dots done={post.boosters} total={post.eligible} />
          <T v="small" muted>{post.boosters} of {post.eligible} boosted</T>
        </View>
        {todo ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Pill compact variant="blue" label="Boost" onPress={() => onBoost(post)} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color.blue }} />
              <T v="tiny" muted style={{ fontVariant: ["tabular-nums"], fontSize: 12 }}>{clock(post.postedAt, now)} since posted</T>
            </View>
          </View>
        ) : post.mine ? (
          <T v="small" muted>Your post. Tap to see who showed up.</T>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Check color={color.blue} />
            <T v="small" muted>You {post.myEngagement.map((e) => VERB[e]).join(" and ")}</T>
          </View>
        )}
      </Card>
    </Pressable>
  );
}

export default function Feed() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useSession();
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pushNote, setPushNote] = useState<string | null>(null);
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

  const { me } = useSession();
  const demo = !!me?.groups.find((g) => g.id === id)?.demo;
  const boost = (p: FeedPost) =>
    boostPost({ demo, groupId: id, postId: p.id, xPostId: p.xPostId, url: p.url, token })
      .then(() => demo && load())
      .catch((e) => setError((e as Error).message));

  const waiting = posts?.filter((p) => !p.mine && p.myEngagement.length === 0).length ?? 0;
  const bell = (
    <IconButton
      onPress={() =>
        Platform.OS === "web"
          ? router.push("/setup")
          : token &&
            registerForPush(token).then((r) =>
              setPushNote(r === "registered" ? "Notifications are on." : r === "denied" ? "Notifications are off. Turn them on in Settings." : "Notifications aren't available here."),
            )
      }
    >
      <Bell color={color.text} />
    </IconButton>
  );

  return (
    <Screen bottomInset={TAB_CLEARANCE} footer={<TabBar groupId={id} active="feed" />}>
      <GroupHeader groupId={id} right={bell} />
      {demo ? (
        <Card style={{ backgroundColor: "#d9e0e3" }}>
          <T v="smallMedium">This is a demo group</T>
          <T v="small" muted>
            {`You're signed in as @${me?.user.handle ?? "you"}, a demo account. Five simulated members post every minute or so and boost each other. Tap Boost to record yours. It also opens a real sample post on X so you can see the flow. Then check the leaderboard. Start a real group from the menu up top when you have an X developer app.`}
          </T>
        </Card>
      ) : null}
      <T v="body" muted style={{ fontSize: 14 }}>
        {posts == null ? " " : waiting ? `${waiting === 1 ? "One post is" : `${waiting} posts are`} waiting on you.` : "You're all caught up."}
      </T>
      <NotifyCard />
      {pushNote ? <Notice tone="blue">{pushNote}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {posts && posts.length === 0 ? (
        <Card>
          <T v="bodyMedium">No posts yet</T>
          <T v="small" muted>When anyone in the group posts on X, it shows up here and everyone else gets a notification.</T>
        </Card>
      ) : null}
      <View style={{ gap: space.md }}>
        {posts?.map((p) => <Post key={p.id} post={p} groupId={id} now={now} onBoost={boost} />)}
      </View>
    </Screen>
  );
}
