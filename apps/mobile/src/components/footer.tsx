import { Linking, Pressable, StyleSheet, View } from "react-native";
import { color, radius, space } from "@/lib/theme";
import { ArrowUpRight, Bolt, GitHub } from "./icons";
import { T } from "./ui";

export const REPO_URL = "https://github.com/griffincockfoster56/group-boost";

const LINKS = [
  { label: "Source code on GitHub", url: REPO_URL, github: true },
  { label: "MIT license", url: `${REPO_URL}/blob/main/LICENSE` },
  { label: "Report an issue", url: `${REPO_URL}/issues` },
  { label: "Run your own copy", url: `${REPO_URL}#deploying` },
  { label: "How it works", url: `${REPO_URL}/blob/main/docs/ARCHITECTURE.md` },
];

function FooterLink({ label, url, github }: { label: string; url: string; github?: boolean }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} style={({ pressed }) => [st.link, pressed && { opacity: 0.6 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        {github ? <GitHub size={16} color={color.text} /> : null}
        <T v="body">{label}</T>
      </View>
      <ArrowUpRight size={16} color={color.muted} />
    </Pressable>
  );
}

/** Landing page footer: Group Boost is open source, here's where everything lives. */
export function Footer() {
  return (
    <View style={st.footer}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={st.mark}>
          <Bolt size={15} color={color.blue} />
        </View>
        <T v="h3">Group Boost</T>
      </View>
      <T muted>
        Open source under the MIT license. Read every line of code, report a bug, or run your own copy with your own X developer app. No ads, no tracking, and your group's data is never sold or shared.
      </T>
      <View>
        {LINKS.map((l) => (
          <FooterLink key={l.label} {...l} />
        ))}
      </View>
      <T v="small" muted>© 2026 Group Boost contributors. Not affiliated with X Corp.</T>
    </View>
  );
}

/** One-line version for inside the app. */
export function FooterLine() {
  return (
    <Pressable onPress={() => Linking.openURL(REPO_URL)} style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "center", paddingVertical: space.sm }}>
      <GitHub size={14} color={color.muted} />
      <T v="small" muted>Group Boost is open source on GitHub</T>
    </Pressable>
  );
}

const st = StyleSheet.create({
  footer: { marginTop: space.xxl, padding: space.xl, borderRadius: radius.lg, backgroundColor: color.card, gap: space.lg },
  mark: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.text, alignItems: "center", justifyContent: "center" },
  link: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
