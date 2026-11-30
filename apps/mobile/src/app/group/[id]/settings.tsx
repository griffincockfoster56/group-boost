import * as Clipboard from "expo-clipboard";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { TAB_CLEARANCE, TabBar } from "@/components/group-nav";
import { FooterLine } from "@/components/footer";
import { TestPushButton } from "@/components/notify-card";
import { Check, Copy, Refresh } from "@/components/icons";
import { Avatar, Field, Header, IconButton, Notice, Pill, Screen, Section, Seg, T } from "@/components/ui";
import { api, APP_URL, type GroupSettings } from "@/lib/api";
import { leaveGroup } from "@/lib/leave";
import { useSession } from "@/lib/session";
import { color, radius, space } from "@/lib/theme";

const INTERVALS = [5, 10, 30, 60].map((s) => ({ value: s, label: `${s}s` }));

export default function Settings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, me, refresh, signOut } = useSession();
  const [g, setG] = useState<GroupSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState("");
  const [bearer, setBearer] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    api<GroupSettings>(`/api/groups/${id}/settings`, { token })
      .then((s) => (setG(s), setError(null)))
      .catch((e) => setError(e.message));
  }, [id, token]);
  useFocusEffect(load);

  async function patch(body: object, note: string) {
    try {
      setG(await api<GroupSettings>(`/api/groups/${id}/settings`, { token, method: "PATCH", body }));
      setSaved(note);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const footer = <TabBar groupId={id} active="settings" />;
  if (!g) {
    return (
      <Screen footer={footer}>
        <Header title="Group" back={false} />
        {error ? <Notice tone="danger">{error}</Notice> : null}
      </Screen>
    );
  }
  const admin = g.role === "admin";
  const link = `${APP_URL}/join/${g.inviteCode}`;

  return (
    <Screen bottomInset={TAB_CLEARANCE} footer={footer}>
      <Header title={g.name} back={false} />

      <Section title="Invite" aside={`${g.memberCount} members`}>
        <View style={st.invite}>
          <T v="title" style={{ flex: 1, letterSpacing: 2, fontVariant: ["tabular-nums"] }}>{g.inviteCode}</T>
          {admin ? (
            <IconButton bg={color.bg} onPress={() => api(`/api/groups/${id}/invite`, { token, method: "POST" }).then(() => (load(), setSaved("New code. Old links no longer work.")))}>
              <Refresh color={color.text} />
            </IconButton>
          ) : null}
          <IconButton bg={color.bg} onPress={() => Clipboard.setStringAsync(link).then(() => setSaved("Invite link copied"))}>
            <Copy color={color.text} />
          </IconButton>
        </View>
        <Pill compact variant="blue" label="Share invite link" onPress={() => Share.share({ message: `Join ${g.name} on Group Boost: ${link}` })} />
      </Section>

      {admin ? (
        <>
          <Section
            title="X API"
            aside={
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Check size={14} color={g.paused ? color.muted : color.blue} />
                <T v="small" color={g.paused ? color.muted : color.blue}>{g.paused ? "Paused" : "Connected"}</T>
              </View>
            }
          >
            <T v="small" muted>{"Your group's own X developer app. Usage is billed to that account, never to Group Boost."}</T>
            <View style={st.field}><T v="small" muted>Client ID</T><T v="small" numberOfLines={1} style={{ maxWidth: 190, fontFamily: "Menlo" }}>{g.x?.clientId}</T></View>
            <Field value={secret} onChangeText={setSecret} secureTextEntry placeholder="Replace client secret" />
            <Field value={bearer} onChangeText={setBearer} secureTextEntry placeholder="Replace bearer token" />
            {secret || bearer ? (
              <Pill compact label="Save keys" onPress={() => patch({ xClientSecret: secret || undefined, xBearerToken: bearer || undefined }, "Keys saved").then(() => (setSecret(""), setBearer("")))} />
            ) : null}
          </Section>

          <Section title="Check for new posts">
            <Seg options={INTERVALS} value={g.pollIntervalSec} onChange={(s) => patch({ pollIntervalSec: s }, `Checking every ${s}s`)} />
            <T v="small" muted>
              {`About ${g.cost.estimate.searchRequestsPer15Min} searches every 15 minutes. Checking often is free when nothing is new: X only charges for posts and people it sends back.`}
            </T>
            {g.cost.estimate.overSearchLimit ? (
              <Notice tone="danger">{`That's over X's limit of 450 searches per 15 minutes for a group this size. Pick a slower interval.`}</Notice>
            ) : null}
            <Pill compact variant="light" label={g.paused ? "Resume tracking" : "Pause tracking"} onPress={() => patch({ paused: !g.paused }, g.paused ? "Tracking resumed" : "Tracking paused")} />
          </Section>

          <CostSection g={g} />
        </>
      ) : null}

      <Section title="Notifications">
        <T v="small" muted>Check that this phone gets a ping when someone posts.</T>
        <TestPushButton />
        <Pill compact variant="light" label="Setup steps" onPress={() => router.push("/setup")} />
      </Section>

      <Section title="Members" aside={String(g.members.length)}>
        {g.members.map((m) => (
          <View key={m.userId} style={st.row}>
            <Avatar handle={m.handle} />
            <T v="body" style={{ flex: 1 }} numberOfLines={1}>{m.name ?? `@${m.handle}`}</T>
            {m.role === "admin" ? (
              <T v="small" muted>Admin</T>
            ) : admin ? (
              <Pressable hitSlop={8} onPress={() => api(`/api/groups/${id}/members/${m.userId}`, { token, method: "DELETE" }).then(load)}>
                <T v="small" muted>Remove</T>
              </Pressable>
            ) : null}
          </View>
        ))}
      </Section>

      {saved ? <Notice tone="blue">{saved}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap", marginTop: space.md }}>
        <Pill
          compact
          variant="light"
          label="Leave group"
          onPress={() =>
            me &&
            leaveGroup({ groupId: id, groupName: g.name, userId: me.user.id, token, isAdmin: admin, refresh }).catch((e) => setError((e as Error).message))
          }
        />
        <Pill compact variant="light" label={`Sign out @${me?.user.handle ?? ""}`} onPress={() => signOut().then(() => router.replace("/"))} />
      </View>
      <FooterLine />
    </Screen>
  );
}

const st = StyleSheet.create({
  invite: { flexDirection: "row", alignItems: "center", gap: 6, padding: 6, paddingLeft: space.xl, borderRadius: radius.pill, backgroundColor: color.card },
  field: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 54, paddingHorizontal: space.xl, borderRadius: radius.pill, backgroundColor: color.card },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, height: 54, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
  costCard: { backgroundColor: color.card, borderRadius: radius.lg, padding: space.lg, gap: 4 },
  howCard: { backgroundColor: color.panel, borderRadius: radius.lg, padding: space.lg, gap: 6 },
});

const usd = (n: number) => (n < 10 ? `$${n.toFixed(2)}` : `$${Math.round(n).toLocaleString("en-US")}`);

/** What the group's admin pays X, how it's billed, and what's been spent. */
function CostSection({ g }: { g: GroupSettings }) {
  const { estimate: e, spentLast30Days: spent, prices } = g.cost;
  const a = e.assumptions;
  return (
    <Section title="What this costs" aside="Paid to X by you">
      <View style={st.costCard}>
        {g.demo ? (
          <>
            <T v="title">Free</T>
            <T v="small" muted>{`This demo runs on a simulated X, so it costs nothing. A real group this size would cost about ${usd(e.monthlyUsd)} a month.`}</T>
          </>
        ) : (
          <>
            <T v="title">{`About ${usd(e.monthlyUsd)} a month`}</T>
            <T v="small" muted>{`Roughly ${usd(e.perPostUsd)} per post across ${e.postsPerMonth.toLocaleString("en-US")} posts a month.`}</T>
          </>
        )}
        <View style={{ gap: 6, marginTop: space.sm }}>
          {e.breakdown.map((b) => (
            <View key={b.label} style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <T v="small" muted>{b.label}</T>
              <T v="small" style={{ fontVariant: ["tabular-nums"] }}>{usd(b.usd)}</T>
            </View>
          ))}
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T v="small" muted>Watching for new posts</T>
            <T v="small">$0.00</T>
          </View>
        </View>
      </View>
      <T v="small" muted>
        {`Assumes ${a.members} members posting ${a.postsPerMemberPerDay} times a day, with about ${a.likersPerPost} likes and ${a.repostersPerPost} reposts per post. Posts that go viral cost more, because X charges for each person who likes them (Group Boost reads at most 100 per check).`}
      </T>
      {spent && !g.demo && spent.postsRead + spent.usersRead > 0 ? (
        <T v="small" muted>{`Last 30 days: at most ${usd(spent.usd)} (${spent.postsRead.toLocaleString("en-US")} posts and ${spent.usersRead.toLocaleString("en-US")} people read). X charges repeats within a day once, so the real bill is usually lower.`}</T>
      ) : null}
      <View style={st.howCard}>
        <T v="smallMedium">How billing works</T>
        <T v="small" muted>{`1. Your group uses your own X developer app, so X bills you directly. Group Boost never sees a payment.`}</T>
        <T v="small" muted>{`2. Buy credits in the X Developer Console (console.x.com). X deducts them as Group Boost reads: $${prices.postRead} per post and $${prices.userRead} per person (X's prices as of ${prices.asOf}).`}</T>
        <T v="small" muted>{`3. Set a monthly spending limit in the console so a viral post can never surprise you. If credits run out, X stops answering and new posts aren't picked up until you top up.`}</T>
      </View>
    </Section>
  );
}
