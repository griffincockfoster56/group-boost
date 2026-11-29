import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { api } from "@/lib/api";
import { registerForPush } from "@/lib/push";
import { useSession } from "@/lib/session";
import { signInWithX } from "@/lib/signin";
import { space } from "@/lib/theme";
import { XLogo } from "./icons";
import { BackBar, Field, Notice, Pill, Screen, T } from "./ui";

type Lookup = { group: { name: string; memberCount: number; inviteCode: string } };

export default function JoinScreen({ initialCode }: { initialCode?: string }) {
  const { setToken } = useSession();
  const [code, setCode] = useState(initialCode ?? "");
  const [found, setFound] = useState<Lookup["group"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup(c = code) {
    setError(null);
    setBusy(true);
    try {
      setFound((await api<Lookup>(`/api/groups/lookup?code=${encodeURIComponent(c.trim())}`)).group);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialCode) void lookup(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      <BackBar />
      {found ? (
        <>
          <T v="label" muted>{found.memberCount} members</T>
          <T v="display">{found.name}</T>
          <T muted>
            Sign in with the X account you post from. The group uses its own X API key, so likes on your posts are counted
            and nobody outside the group sees them.
          </T>
          <View style={{ gap: space.md }}>
            <Pill variant="blue" label="Sign in with X" icon={<XLogo color="#fff" />} onPress={signIn} busy={busy} />
            <Pill variant="ghost" label="Different code" onPress={() => setFound(null)} />
          </View>
        </>
      ) : (
        <>
          <T v="display">Join a group</T>
          <T muted>Enter the code from your group admin, or open their invite link.</T>
          <Field label="Invite code" value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="K8MU7SZN" autoCapitalize="characters" maxLength={12} onSubmitEditing={() => lookup()} />
          <Pill label="Continue" onPress={() => lookup()} busy={busy} disabled={code.trim().length < 4} />
        </>
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </Screen>
  );
}
