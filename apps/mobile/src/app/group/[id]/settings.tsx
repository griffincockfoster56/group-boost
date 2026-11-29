import * as Clipboard from "expo-clipboard";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { TAB_CLEARANCE, TabBar } from "@/components/group-nav";
import { Check, Copy, Refresh } from "@/components/icons";
import { Avatar, Field, Header, IconButton, Notice, Pill, Screen, Section, Seg, T } from "@/components/ui";
import { api, API_URL, type GroupSettings } from "@/lib/api";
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
  const link = `${API_URL}/join/${g.inviteCode}`;
  const usage = g.usageLast30Days?.reduce((n, u) => n + u.calls, 0) ?? 0;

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
              About {g.estimate.total.toLocaleString("en-US")} X API requests a month at this size: {g.estimate.search.toLocaleString("en-US")} watching for posts,{" "}
              {g.estimate.engagement.toLocaleString("en-US")} tracking engagement.{usage ? ` ${usage.toLocaleString("en-US")} used in the last 30 days.` : ""}
            </T>
            <Pill compact variant="light" label={g.paused ? "Resume tracking" : "Pause tracking"} onPress={() => patch({ paused: !g.paused }, g.paused ? "Tracking resumed" : "Tracking paused")} />
          </Section>
        </>
      ) : null}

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
          onPress={() => api(`/api/groups/${id}/members/${me?.user.id}`, { token, method: "DELETE" }).then(refresh).then(() => router.replace("/"))}
        />
        <Pill compact variant="light" label={`Sign out @${me?.user.handle ?? ""}`} onPress={() => signOut().then(() => router.replace("/"))} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  invite: { flexDirection: "row", alignItems: "center", gap: 6, padding: 6, paddingLeft: space.xl, borderRadius: radius.pill, backgroundColor: color.card },
  field: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 54, paddingHorizontal: space.xl, borderRadius: radius.pill, backgroundColor: color.card },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, height: 54, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
});
