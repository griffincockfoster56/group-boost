import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Copy, XLogo } from "@/components/icons";
import { Chips, Field, Header, Notice, Pill, Screen, StepPanel, T } from "@/components/ui";
import { api, API_URL } from "@/lib/api";
import { registerForPush } from "@/lib/push";
import { useSession } from "@/lib/session";
import { signInWithX } from "@/lib/signin";
import { color, radius, space } from "@/lib/theme";

type Created = { group: { id: string; inviteCode: string }; setupToken: string };

const INTERVALS = [5, 10, 30, 60].map((s) => ({ value: s, label: `${s}s` }));

/**
 * The admin brings the group's own X developer app. Every member signs in
 * through it and the poller uses its bearer token, so X bills the group, not us.
 */
export default function Create() {
  const { setToken } = useSession();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [bearer, setBearer] = useState("");
  const [interval, setPollInterval] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const callback = `${API_URL}/api/auth/x/callback`;

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const created = await api<Created>("/api/groups", {
        body: { name, xClientId: clientId, xClientSecret: clientSecret || undefined, xBearerToken: bearer, pollIntervalSec: interval },
      });
      const res = await signInWithX({ setup: created.setupToken });
      if (!res) return setError("Sign in was cancelled. Your group exists; sign in from the start screen with its code.");
      await setToken(res.session);
      void registerForPush(res.session);
      router.replace(`/group/${res.groupId}/settings`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const back = () => (step === 1 ? (router.canGoBack() ? router.back() : router.replace("/")) : setStep(step - 1));
  const next = (enabled: boolean) => <Pill compact label="Continue" disabled={!enabled} onPress={() => setStep(step + 1)} />;

  return (
    <Screen>
      <Header title="Start a group" />
      {step === 1 ? (
        <StepPanel step={1} of={4} title="What's the group called?" onBack={back} next={next(name.trim().length > 0)}>
          <Field value={name} onChangeText={setName} placeholder="Founders Boost" autoCapitalize="words" autoFocus />
        </StepPanel>
      ) : step === 2 ? (
        <StepPanel step={2} of={4} title="Connect your group's X app" onBack={back} next={next(clientId.trim().length > 0)}>
          <T v="small" muted style={{ textAlign: "center" }}>
            At developer.x.com, create an app, turn on OAuth 2.0 (Web App) and add this callback URL.
          </T>
          <Pressable
            onPress={() => Clipboard.setStringAsync(callback).then(() => setCopied(true))}
            style={{ flexDirection: "row", alignItems: "center", gap: space.sm, backgroundColor: color.card, borderRadius: radius.pill, paddingVertical: 12, paddingHorizontal: space.lg }}
          >
            <T v="small" numberOfLines={1} style={{ flex: 1, fontFamily: "Menlo" }}>{callback}</T>
            <Copy size={16} color={copied ? color.blue : color.muted} />
          </Pressable>
          <Field value={clientId} onChangeText={setClientId} placeholder="OAuth 2.0 Client ID" />
          <Field value={clientSecret} onChangeText={setClientSecret} placeholder="Client secret" secureTextEntry hint="Encrypted on the server. Never shown again." />
        </StepPanel>
      ) : step === 3 ? (
        <StepPanel step={3} of={4} title="How fast should it notice posts?" onBack={back} next={next(bearer.trim().length > 0)}>
          <Field value={bearer} onChangeText={setBearer} placeholder="App bearer token" secureTextEntry hint="Used to watch for new posts. Billed to your X app." />
          <T v="small" muted style={{ textAlign: "center", marginTop: space.sm }}>Check for new posts every</T>
          <Chips options={INTERVALS} value={interval} onChange={setPollInterval} />
        </StepPanel>
      ) : (
        <StepPanel
          step={4}
          of={4}
          title={`Create ${name} and sign in`}
          onBack={back}
          next={<Pill compact variant="blue" label="Sign in with X" Icon={XLogo} busy={busy} onPress={create} />}
        >
          <View style={{ gap: 6, alignItems: "center" }}>
            <T v="small" muted>{`You'll be the admin. Checking every ${interval}s.`}</T>
            <T v="small" muted>{"Invite people from the Group tab once you're in."}</T>
          </View>
        </StepPanel>
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </Screen>
  );
}
