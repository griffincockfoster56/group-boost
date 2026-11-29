import { router } from "expo-router";
import { useEffect, useState } from "react";
import { TextInput, View } from "react-native";
import { api } from "@/lib/api";
import { registerForPush } from "@/lib/push";
import { useSession } from "@/lib/session";
import { signInWithX } from "@/lib/signin";
import { color, radius, space, type } from "@/lib/theme";
import { XLogo } from "./icons";
import { Avatar, Card, Header, Notice, Pill, Screen, StepPanel, T } from "./ui";

type Found = { name: string; memberCount: number; inviteCode: string };

export default function JoinScreen({ initialCode }: { initialCode?: string }) {
  const { setToken } = useSession();
  const [code, setCode] = useState(initialCode ?? "");
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup(c = code) {
    setError(null);
    setBusy(true);
    try {
      setFound((await api<{ group: Found }>(`/api/groups/lookup?code=${encodeURIComponent(c.trim())}`)).group);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Deep link (groupboost://join/CODE): look the group up straight away.
  useEffect(() => {
    if (!initialCode) return;
    let alive = true;
    api<{ group: Found }>(`/api/groups/lookup?code=${encodeURIComponent(initialCode.trim())}`)
      .then((r) => alive && setFound(r.group))
      .catch((e) => alive && setError((e as Error).message));
    return () => {
      alive = false;
    };
  }, [initialCode]);

  async function signIn() {
    if (!found) return;
    setBusy(true);
    setError(null);
    try {
      const res = await signInWithX({ invite: found.inviteCode });
      if (!res) return;
      await setToken(res.session);
      void registerForPush(res.session);
      router.replace(`/group/${res.groupId}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="Join a group" />
      {found ? (
        <StepPanel
          step={2}
          of={2}
          title={`Join ${found.name}`}
          onBack={() => setFound(null)}
          next={<Pill compact variant="blue" label="Sign in with X" Icon={XLogo} busy={busy} onPress={signIn} />}
        >
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
              <Avatar handle={found.name} size={44} />
              <View>
                <T v="bodyMedium">{found.name}</T>
                <T v="small" muted>{found.memberCount} members</T>
              </View>
            </View>
            <T v="small" muted>
              The group pays for its own X API usage. Sign in with the X account you post from so likes on your posts count.
            </T>
          </Card>
        </StepPanel>
      ) : (
        <StepPanel
          step={1}
          of={2}
          title="Enter your invite code"
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          next={<Pill compact label="Continue" busy={busy} disabled={code.trim().length < 8} onPress={() => lookup()} />}
        >
          <CodeInput value={code} onChange={setCode} onSubmit={() => lookup()} />
          <T v="small" muted style={{ textAlign: "center" }}>Ask your group admin, or open their invite link.</T>
        </StepPanel>
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </Screen>
  );
}

/** Eight pill cells over one hidden input. */
function CodeInput({ value, onChange, onSubmit }: { value: string; onChange: (v: string) => void; onSubmit: () => void }) {
  const cells = Array.from({ length: 8 }, (_, i) => value[i] ?? "");
  return (
    <View>
      <View style={{ flexDirection: "row", gap: 6, justifyContent: "center" }}>
        {cells.map((c, i) => (
          <View key={i} style={{ width: 34, height: 48, borderRadius: radius.pill, backgroundColor: color.card, alignItems: "center", justifyContent: "center", borderWidth: i === value.length ? 1.5 : 0, borderColor: color.text }}>
            <T v="h3" style={{ fontSize: 20 }}>{c}</T>
          </View>
        ))}
      </View>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 8))}
        onSubmitEditing={onSubmit}
        autoCapitalize="characters"
        autoCorrect={false}
        autoFocus
        maxLength={8}
        style={[type.body, { position: "absolute", inset: 0, opacity: 0.01, color: "transparent" }]}
      />
    </View>
  );
}
