import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color, ease, radius, space, type } from "@/lib/theme";
import { ArrowLeft, ArrowRight, ChevronLeft } from "./icons";

export function Screen({ children, scroll = true, footer, bottomInset = 40 }: { children: ReactNode; scroll?: boolean; footer?: ReactNode; bottomInset?: number }) {
  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      {scroll ? (
        <ScrollView contentContainerStyle={[s.body, { paddingBottom: bottomInset }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[s.body, { flex: 1, paddingBottom: bottomInset }]}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}

export function T({ v = "body", muted, color: c, style, children, numberOfLines }: { v?: keyof typeof type; muted?: boolean; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number }) {
  return (
    <Text numberOfLines={numberOfLines} style={[type[v] as TextStyle, { color: c ?? (muted ? color.muted : color.text) }, style]}>
      {children}
    </Text>
  );
}

/**
 * SOHub pill: label plus a clipped circular badge. On press the pill grows and the
 * icon slides out right while an identical copy slides in from the left.
 *   dark  = black pill, dark badge     blue = black pill, Twitter-blue badge (primary)
 *   light = pale pill, near-white badge
 */
export function Pill({
  label,
  onPress,
  variant = "dark",
  Icon = ArrowRight,
  busy,
  disabled,
  compact,
  stretch,
}: {
  label: string;
  onPress: () => void;
  variant?: "dark" | "blue" | "light";
  Icon?: (p: { size?: number; color: string }) => ReactNode;
  busy?: boolean;
  disabled?: boolean;
  compact?: boolean;
  stretch?: boolean;
}) {
  const [p] = useState(() => new Animated.Value(0));
  const run = (to: number) =>
    Animated.timing(p, { toValue: to, duration: ease.ms, easing: Easing.bezier(...ease.conveyor), useNativeDriver: true }).start();

  const dark = variant !== "light";
  const bg = dark ? color.text : color.panel;
  const fg = dark ? color.onDark : color.text;
  const badgeBg = variant === "blue" ? color.blue : dark ? color.ink2 : color.badgeLight;
  const badgeFg = variant === "light" ? color.text : color.onDark;
  const size = compact ? 36 : 44;
  const travel = size * 1.1;

  return (
    <Pressable onPress={onPress} onPressIn={() => run(1)} onPressOut={() => run(0)} disabled={disabled || busy} style={stretch ? undefined : { alignSelf: "flex-start" }}>
      <Animated.View
        style={[
          s.pill,
          { backgroundColor: bg, opacity: disabled ? 0.35 : 1, transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }] },
          stretch && { justifyContent: "space-between" },
        ]}
      >
        <Text style={[compact ? type.smallMedium : type.bodyMedium, { color: fg, paddingLeft: compact ? 18 : 24, paddingRight: compact ? 14 : 20 }]}>{label}</Text>
        <View style={[s.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: badgeBg }]}>
          {busy ? (
            <ActivityIndicator color={badgeFg} size="small" />
          ) : (
            <>
              <Animated.View style={{ transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, travel] }) }] }}>
                <Icon size={compact ? 15 : 18} color={badgeFg} />
              </Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, s.center, { transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [-travel, 0] }) }] }]}>
                <Icon size={compact ? 15 : 18} color={badgeFg} />
              </Animated.View>
            </>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

export function IconButton({ onPress, children, size = 40, bg = color.card }: { onPress?: () => void; children: ReactNode; size?: number; bg?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={({ pressed }) => [s.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, opacity: pressed ? 0.7 : 1 }]}>
      {children}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string; hint?: string }) {
  const { label, hint, style, ...rest } = props;
  return (
    <View style={{ gap: space.sm }}>
      {label ? <T v="small" muted style={{ paddingLeft: space.xl }}>{label}</T> : null}
      <TextInput placeholderTextColor={color.faint} autoCapitalize="none" autoCorrect={false} style={[s.input, style]} {...rest} />
      {hint ? <T v="tiny" muted style={{ paddingLeft: space.xl }}>{hint}</T> : null}
    </View>
  );
}

export function Card({ children, style, highlight }: { children: ReactNode; style?: ViewStyle; highlight?: boolean }) {
  return <View style={[s.card, highlight && { borderWidth: 1.5, borderColor: color.blue }, style]}>{children}</View>;
}

export function Avatar({ handle, size = 34, dim }: { handle?: string | null; size?: number; dim?: boolean }) {
  return (
    <View style={[s.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: color.line, opacity: dim ? 0.45 : 1 }]}>
      <Text style={[type.smallMedium, { color: color.text, fontSize: size * 0.36 }]}>{(handle ?? "?").slice(0, 2).toUpperCase()}</Text>
    </View>
  );
}

/** One short bar per eligible member; filled bars have boosted. */
export function Dots({ done, total }: { done: number; total: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 3 }}>
      {Array.from({ length: Math.max(total, 1) }, (_, i) => (
        <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i < done ? color.text : color.line }} />
      ))}
    </View>
  );
}

export function Seg<V extends string | number>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={s.seg}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={[s.segBtn, on && { backgroundColor: color.text }]}>
            <T v="smallMedium" color={on ? color.onDark : color.muted}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Rule() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color.line }} />;
}

export function Header({ title, right, back = true }: { title?: string; right?: ReactNode; back?: boolean }) {
  return (
    <View style={s.header}>
      {back ? (
        <IconButton onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>
          <ChevronLeft color={color.text} />
        </IconButton>
      ) : (
        <View style={{ width: 40 }} />
      )}
      {title ? <T v="h3">{title}</T> : <View />}
      <View style={{ minWidth: 40, alignItems: "flex-end" }}>{right}</View>
    </View>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: space.md }}>
        <T v="bodyMedium">{title}</T>
        {typeof aside === "string" ? <T v="small" muted>{aside}</T> : aside}
      </View>
      {children}
    </View>
  );
}

export function Stat({ value, label, Icon }: { value: string; label: string; Icon?: (p: { size?: number; color: string }) => ReactNode }) {
  return (
    <View style={s.stat}>
      <T v="number">{value}</T>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {Icon ? <Icon size={13} color={color.muted} /> : null}
        <T v="tiny" muted>{label}</T>
      </View>
    </View>
  );
}

export function Notice({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "danger" | "blue" }) {
  return <T v="small" color={tone === "danger" ? color.danger : tone === "blue" ? color.blue : color.muted}>{children}</T>;
}

/** The oversized, cropped wordmark that bleeds off the top-left edge. */
export function Giant({ text = "boost" }: { text?: string }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: -22, left: -34, right: -400 }}>
      <Text numberOfLines={1} style={[type.giant as TextStyle, { color: color.text }]}>{text}</Text>
    </View>
  );
}

/**
 * SOHub's step panel: a large rounded pale panel holding one question at a time,
 * with Go back / Continue pills pinned to its lower corners.
 */
export function StepPanel({
  step,
  of,
  eyebrow,
  title,
  children,
  onBack,
  next,
}: {
  step: number;
  of: number;
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  onBack?: () => void;
  next?: ReactNode;
}) {
  return (
    <View style={s.panel}>
      <View style={{ gap: space.md, alignItems: "center" }}>
        <T v="small" muted>{eyebrow ?? `Step ${step} of ${of}`}</T>
        <T v="title" style={{ textAlign: "center" }}>{title}</T>
      </View>
      <View style={{ gap: space.md, width: "100%" }}>{children}</View>
      <View style={s.panelFoot}>
        {onBack ? <Pill compact label="Go back" Icon={ArrowLeft} onPress={onBack} /> : <View />}
        {next}
      </View>
    </View>
  );
}

/** Selectable pill chips, as in SOHub's project-type step. */
export function Chips<V extends string | number>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm, justifyContent: "center" }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={[s.chip, { backgroundColor: on ? color.card : color.ink2 }]}>
            <T v="smallMedium" color={on ? color.text : color.onDark}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  body: { paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.lg },
  center: { alignItems: "center", justifyContent: "center" },
  pill: { flexDirection: "row", alignItems: "center", padding: 5, borderRadius: radius.pill },
  badge: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
  input: { height: 54, borderRadius: radius.pill, backgroundColor: color.card, color: color.text, paddingHorizontal: space.xl, fontSize: 16, fontFamily: "InterTight_400Regular" },
  card: { borderRadius: radius.lg, backgroundColor: color.card, padding: space.lg, gap: space.md },
  seg: { flexDirection: "row", padding: 3, borderRadius: radius.pill, backgroundColor: color.well },
  segBtn: { flex: 1, height: 34, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 52 },
  stat: { flex: 1, gap: 4, paddingVertical: space.md, paddingHorizontal: 10, borderRadius: radius.md, backgroundColor: color.card },
  panel: { borderRadius: radius.lg, backgroundColor: color.panel, paddingHorizontal: space.lg, paddingTop: space.xxl, paddingBottom: space.lg, gap: space.xl, alignItems: "center", minHeight: 460, justifyContent: "space-between" },
  panelFoot: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", width: "100%" },
  chip: { height: 40, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: "center" },
});
