import { router } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color, radius, space, type } from "@/lib/theme";
import { ArrowRight, ChevronLeft } from "./icons";

export function Screen({ children, scroll = true, onRefresh }: { children: ReactNode; scroll?: boolean; onRefresh?: () => void }) {
  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      {scroll ? (
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" onScrollEndDrag={onRefresh}>
          {children}
        </ScrollView>
      ) : (
        <View style={[s.scroll, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function T({ v = "body", muted, style, children, numberOfLines }: { v?: keyof typeof type; muted?: boolean; style?: TextStyle; children: ReactNode; numberOfLines?: number }) {
  return (
    <Text numberOfLines={numberOfLines} style={[type[v] as TextStyle, { color: muted ? color.muted : color.text }, style]}>
      {children}
    </Text>
  );
}

/** Pill button with a circular icon badge on the right. */
export function Pill({
  label,
  onPress,
  variant = "primary",
  icon,
  busy,
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "ghost" | "blue";
  icon?: ReactNode;
  busy?: boolean;
  disabled?: boolean;
}) {
  const fg = variant === "primary" ? color.bg : color.text;
  const bg = variant === "primary" ? color.text : variant === "blue" ? color.blue : "transparent";
  const badge = variant === "primary" ? color.bg : variant === "blue" ? "rgba(0,0,0,0.18)" : color.raised;
  const badgeFg = variant === "primary" ? color.text : color.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        s.pill,
        { backgroundColor: bg, borderColor: variant === "ghost" ? color.line : bg, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      <Text style={[s.pillLabel, { color: fg }]}>{label}</Text>
      <View style={[s.badge, { backgroundColor: badge }]}>
        {busy ? <ActivityIndicator color={badgeFg} size="small" /> : (icon ?? <ArrowRight color={badgeFg} />)}
      </View>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string; hint?: string }) {
  const { label, hint, style, ...rest } = props;
  return (
    <View style={{ gap: space.sm }}>
      <T v="label" muted>{label}</T>
      <TextInput placeholderTextColor={color.faint} autoCapitalize="none" autoCorrect={false} style={[s.input, style]} {...rest} />
      {hint ? <T v="label" style={{ color: color.faint }}>{hint}</T> : null}
    </View>
  );
}

export function Avatar({ handle, size = 36, highlight }: { handle?: string | null; size?: number; highlight?: boolean }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: highlight ? color.blue : color.raised, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: color.text, fontWeight: "600", fontSize: size * 0.4 }}>{(handle ?? "?").slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

export function Rule() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color.line }} />;
}

export function BackBar({ title, right }: { title?: string; right?: ReactNode }) {
  return (
    <View style={s.backBar}>
      <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={s.back}>
        <ChevronLeft color={color.text} />
      </Pressable>
      {title ? <T v="label" muted>{title}</T> : <View />}
      <View style={{ minWidth: 36, alignItems: "flex-end" }}>{right}</View>
    </View>
  );
}

export function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="number" style={accent ? { color: color.blue } : undefined}>{value}</T>
      <T v="label" muted>{label}</T>
    </View>
  );
}

export function Notice({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "danger" }) {
  return <T v="label" style={{ color: tone === "danger" ? color.danger : color.muted }}>{children}</T>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  scroll: { padding: space.xl, gap: space.xl, paddingBottom: space.xxl * 2 },
  pill: { height: 56, borderRadius: radius.pill, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: space.xl, paddingRight: 6 },
  pillLabel: { fontSize: 16, fontWeight: "600" },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  input: { height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, color: color.text, paddingHorizontal: space.lg, fontSize: 16 },
  backBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: -space.sm },
  back: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: color.line, alignItems: "center", justifyContent: "center" },
});
