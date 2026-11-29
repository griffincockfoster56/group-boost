import * as Clipboard from "expo-clipboard";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Share, View } from "react-native";
import { GroupNav } from "@/components/group-nav";
import { Copy } from "@/components/icons";
import { Field, Notice, Pill, Rule, Screen, T } from "@/components/ui";
import { api, API_URL, type GroupSettings } from "@/lib/api";
import { useSession } from "@/lib/session";
import { color, radius, space } from "@/lib/theme";

const INTERVALS = [5, 10, 30, 60];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <T v="label" muted>{title}</T>
      {children}
    </View>
  );
}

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

  if (!g) return <Screen><GroupNav groupId={id} active="settings" />{error ? <Notice tone="danger">{error}</Notice> : null}</Screen>;
  const admin = g.role === "admin";
  const link = `${API_URL}/join/${g.inviteCode}`;

  return (
    <Screen>
      <GroupNav groupId={id} active="settings" />

      <Section title="Invite">
        <Pressable onPress={() => Clipboard.setStringAsync(g.inviteCode).then(() => setSaved("Code copied"))} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <T v="display" style={{ letterSpacing: 4, fontVariant: ["tabular-nums"] }}>{g.inviteCode}</T>
          <Copy color={color.muted} />
        </Pressable>
        <Pill variant="ghost" label="Share invite link" onPress={() => Share.share({ message: `Join ${g.name} on Group Boost: ${link}` })} />
        {admin ? (
          <Pressable onPress={() => api<{ inviteCode: string }>(`/api/groups/${id}/invite`, { token, method: "POST" }).then(() => (load(), setSaved("New code. Old links no longer work.")))}>
            <T v="label" muted>Rotate code</T>
          </Pressable>
        ) : null}
      </Section>
      <Rule />

      {admin ? (
        <>
          <Section title="Check for new posts every">
            <View style={{ flexDirection: "row", gap: space.sm }}>
              {INTERVALS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => patch({ pollIntervalSec: s }, `Polling every ${s}s`)}
                  style={{ flex: 1, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: g.pollIntervalSec === s ? color.text : "transparent", borderWidth: 1, borderColor: g.pollIntervalSec === s ? color.text : color.line }}
                >
                  <T v="label" style={{ color: g.pollIntervalSec === s ? color.bg : color.muted, fontWeight: "600" }}>{s}s</T>
                </Pressable>
              ))}
            </View>
            <T v="label" muted>
              About {g.estimate.total.toLocaleString()} X API requests a month at this size ({g.estimate.search.toLocaleString()} watching for posts,{" "}
              {g.estimate.engagement.toLocaleString()} tracking engagement). Billed to this group's X app.
            </T>
            {g.usageLast30Days?.length ? (
              <T v="label" style={{ color: color.faint }}>
                Last 30 days: {g.usageLast30Days.reduce((n, u) => n + u.calls, 0).toLocaleString()} requests, {g.usageLast30Days.reduce((n, u) => n + u.results, 0).toLocaleString()} results read.
              </T>
            ) : null}
            <Pill variant="ghost" label={g.paused ? "Resume tracking" : "Pause tracking"} onPress={() => patch({ paused: !g.paused }, g.paused ? "Resumed" : "Paused")} />
          </Section>
          <Rule />
          <Section title="X app">
            <T v="label">Client ID  <T v="label" muted>{g.x?.clientId}</T></T>
            <Field label="Replace client secret" value={secret} onChangeText={setSecret} secureTextEntry placeholder="••••••••" />
            <Field label="Replace bearer token" value={bearer} onChangeText={setBearer} secureTextEntry placeholder="••••••••" />
            <Pill
              label="Save keys"
              disabled={!secret && !bearer}
              onPress={() => patch({ xClientSecret: secret || undefined, xBearerToken: bearer || undefined }, "Keys saved").then(() => (setSecret(""), setBearer("")))}
            />
          </Section>
          <Rule />
        </>
      ) : null}

      <Section title={`Members · ${g.members.length}`}>
        {g.members.map((m) => (
          <View key={m.userId} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <T v="label" style={{ fontWeight: "600" }}>@{m.handle}{m.role === "admin" ? <T v="label" muted>  admin</T> : null}</T>
            {admin && m.userId !== me?.user.id ? (
              <Pressable onPress={() => api(`/api/groups/${id}/members/${m.userId}`, { token, method: "DELETE" }).then(load)}>
                <T v="label" style={{ color: color.danger }}>Remove</T>
              </Pressable>
            ) : null}
          </View>
        ))}
      </Section>
      <Rule />

      {saved ? <Notice>{saved}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <View style={{ gap: space.md }}>
        <Pill
          variant="ghost"
          label="Leave group"
          onPress={() => api(`/api/groups/${id}/members/${me?.user.id}`, { token, method: "DELETE" }).then(refresh).then(() => router.replace("/"))}
        />
        <Pressable onPress={() => signOut().then(() => router.replace("/"))}>
          <T v="label" muted>Sign out @{me?.user.handle}</T>
        </Pressable>
      </View>
    </Screen>
  );
}
