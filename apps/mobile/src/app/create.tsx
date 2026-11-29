import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { XLogo } from "@/components/icons";
import { BackBar, Field, Notice, Pill, Screen, T } from "@/components/ui";
import { api, API_URL } from "@/lib/api";
import { registerForPush } from "@/lib/push";
import { useSession } from "@/lib/session";
import { signInWithX } from "@/lib/signin";
import { space } from "@/lib/theme";

type Created = { group: { id: string; inviteCode: string }; setupToken: string };

/**
 * The admin brings the group's own X developer app. Every member signs in
 * through it and the poller uses its bearer token, so X bills the group, not us.
 */
export default function Create() {
  const { setToken } = useSession();
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [bearer, setBearer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const created = await api<Created>("/api/groups", {
        body: { name, xClientId: clientId, xClientSecret: clientSecret || undefined, xBearerToken: bearer },
      });
      const res = await signInWithX({ setup: created.setupToken });
      if (!res) return setError("Sign in was cancelled. Your group exists; sign in again from the start screen with its code.");
      await setToken(res.session);
      void registerForPush(res.session);
      router.replace(`/group/${res.groupId}/settings`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <BackBar />
      <T v="display">Start a group</T>
      <T muted>
        Create an app at developer.x.com with OAuth 2.0 turned on (type: Web App), and add this callback URL:
      </T>
      <T v="label" style={{ fontFamily: "Menlo" }}>{API_URL}/api/auth/x/callback</T>
      <View style={{ gap: space.lg }}>
        <Field label="Group name" value={name} onChangeText={setName} placeholder="Founders Circle" autoCapitalize="words" />
        <Field label="OAuth 2.0 Client ID" value={clientId} onChangeText={setClientId} />
        <Field label="OAuth 2.0 Client Secret" value={clientSecret} onChangeText={setClientSecret} secureTextEntry hint="Stored encrypted. Never shown again." />
        <Field label="Bearer token" value={bearer} onChangeText={setBearer} secureTextEntry hint="Used to watch for new posts. Usage is billed to this app." />
      </View>
      <Pill variant="blue" label="Create and sign in with X" icon={<XLogo color="#fff" />} busy={busy} disabled={!name || !clientId || !bearer} onPress={create} />
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </Screen>
  );
}
