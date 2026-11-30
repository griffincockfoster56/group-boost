import type { ReactNode } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { color, font, radius, space } from "@/lib/theme";
import { Check } from "./icons";
import { T } from "./ui";

/** Little drawings of the iPhone UI for each step, in the app's own palette. */

function ShareIcon({ size = 22, c = color.blue }: { size?: number; c?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3v12M8 7l4-4 4 4" />
      <Path d="M7 10H5v11h14V10h-2" />
    </Svg>
  );
}

function AddSquare({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color.text} strokeWidth={1.8} strokeLinecap="round">
      <Rect x={4} y={4} width={16} height={16} rx={4} />
      <Path d="M12 8.5v7M8.5 12h7" />
    </Svg>
  );
}

function Stage({ children }: { children: ReactNode }) {
  return <View style={st.stage}>{children}</View>;
}

/** Safari's bottom toolbar with the ••• / Share button ringed in blue. */
function SafariBar() {
  return (
    <Stage>
      <View style={st.safari}>
        <View style={st.sBtn}><Text style={st.sGlyph}>‹</Text></View>
        <View style={st.sUrl}><Text numberOfLines={1} style={st.sUrlText}>boostgroup.vercel.app</Text></View>
        <View style={[st.sBtn, st.ring]}><Text style={[st.sGlyph, { letterSpacing: 1 }]}>•••</Text></View>
      </View>
      <View style={st.menu}>
        <View style={[st.menuRow, st.ringSoft]}>
          <ShareIcon size={18} />
          <Text style={st.menuText}>Share</Text>
        </View>
      </View>
    </Stage>
  );
}

/** The share sheet row to tap. */
function ShareSheet() {
  return (
    <Stage>
      <View style={st.sheet}>
        <View style={st.sheetRow}><Text style={st.menuTextMuted}>Copy</Text></View>
        <View style={st.sheetRow}><Text style={st.menuTextMuted}>Add to Favorites</Text></View>
        <View style={[st.sheetRow, st.ringSoft, { backgroundColor: color.card }]}>
          <Text style={st.menuText}>Add to Home Screen</Text>
          <AddSquare size={18} />
        </View>
      </View>
    </Stage>
  );
}

/** The app icon as it appears on the Home Screen. */
function HomeIcon() {
  return (
    <Stage>
      <View style={{ alignItems: "center", gap: 6 }}>
        <Image source={require("../../assets/images/icon.png")} style={{ width: 64, height: 64, borderRadius: 15 }} />
        <Text style={[st.menuText, { fontSize: 12 }]}>Group Boost</Text>
      </View>
    </Stage>
  );
}

/** iOS's permission prompt with Allow ringed. */
function AllowPrompt() {
  return (
    <Stage>
      <View style={st.alert}>
        <Text style={st.alertTitle}>“Group Boost” Would Like to Send You Notifications</Text>
        <View style={st.alertButtons}>
          <Text style={st.alertBtn}>Don’t Allow</Text>
          <View style={[st.alertAllow, st.ringSoft]}><Text style={[st.alertBtn, { fontFamily: font.medium }]}>Allow</Text></View>
        </View>
      </View>
    </Stage>
  );
}

function Step({ n, title, body, art, done, important }: { n: number; title: string; body?: string; art: ReactNode; done?: boolean; important?: boolean }) {
  return (
    <View style={[st.step, important && !done && st.important]}>
      {important && !done ? (
        <View style={st.importantTag}>
          <Text style={st.importantText}>Important</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
        <View style={[st.num, done && { backgroundColor: color.blue }]}>
          {done ? <Check size={14} color={color.onDark} /> : <Text style={st.numText}>{n}</Text>}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="bodyMedium">{title}</T>
          {body ? <T v="small" muted>{body}</T> : null}
        </View>
      </View>
      {art}
    </View>
  );
}

/**
 * Walkthrough for getting notifications from the web app on iPhone.
 * `installed` hides the Home Screen steps once the app is opened from there.
 */
export function SetupGuide({ installed, action }: { installed: boolean; action?: ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <Step
        n={1}
        done={installed}
        title="Open Safari's menu, then tap Share"
        body="Tap ••• at the bottom right. On older iPhones, tap the Share button in the toolbar instead."
        art={installed ? null : <SafariBar />}
      />
      <Step n={2} done={installed} title="Tap Add to Home Screen" body="Scroll the share sheet if you don't see it, then tap Add." art={installed ? null : <ShareSheet />} />
      <Step
        n={3}
        important
        done={installed}
        title="Leave Safari and open Group Boost from your Home Screen"
        body="After you tap Add, Safari stays open. Close it, find the new Group Boost icon on your Home Screen, and open the app from there. Notifications only work in that Home Screen app, so allowing them in Safari doesn't count. The Home Screen app starts signed out, so join your group or start the demo again there."
        art={installed ? null : <HomeIcon />}
      />
      <Step
        n={4}
        important={!installed}
        title="In the Home Screen app, turn on notifications and tap Allow"
        body="Tap Turn on notifications, then Allow. Then send yourself a test below to make sure it works."
        art={<AllowPrompt />}
      />
      {action}
    </View>
  );
}

/** Shown when notifications were blocked. */
export function UnblockSteps() {
  return (
    <View style={{ gap: 4 }}>
      <T v="bodyMedium">Notifications are blocked</T>
      <T v="small" muted>Open iPhone Settings, then Notifications, then Group Boost, and turn on Allow Notifications. Then come back here.</T>
    </View>
  );
}

const st = StyleSheet.create({
  step: { backgroundColor: color.card, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  important: { borderWidth: 2, borderColor: color.blue },
  importantTag: { alignSelf: "flex-start", backgroundColor: color.blue, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  importantText: { color: color.onDark, fontFamily: font.medium, fontSize: 12 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: color.text, alignItems: "center", justifyContent: "center", marginTop: 1 },
  numText: { color: color.onDark, fontFamily: font.medium, fontSize: 13 },
  stage: { backgroundColor: color.bg, borderRadius: radius.md, padding: space.lg, alignItems: "center", justifyContent: "center", minHeight: 120, gap: space.sm },
  safari: { flexDirection: "row", alignItems: "center", gap: 8, width: "100%" },
  sBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.card, alignItems: "center", justifyContent: "center" },
  sGlyph: { fontSize: 18, color: color.text, fontFamily: font.medium },
  sUrl: { flex: 1, height: 40, borderRadius: 20, backgroundColor: color.card, justifyContent: "center", paddingHorizontal: 14 },
  sUrlText: { fontSize: 13, color: color.text, fontFamily: font.regular },
  ring: { borderWidth: 2, borderColor: color.blue },
  ringSoft: { borderWidth: 1.5, borderColor: color.blue },
  menu: { alignSelf: "flex-end", backgroundColor: color.card, borderRadius: 14, padding: 4 },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
  menuText: { fontSize: 14, color: color.text, fontFamily: font.medium },
  menuTextMuted: { fontSize: 14, color: color.muted, fontFamily: font.regular },
  sheet: { width: "100%", backgroundColor: color.well, borderRadius: 14, padding: 4, gap: 2 },
  sheetRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10 },
  alert: { width: 250, backgroundColor: color.card, borderRadius: 16, overflow: "hidden" },
  alertTitle: { textAlign: "center", fontSize: 14, lineHeight: 19, color: color.text, fontFamily: font.medium, padding: 14 },
  alertButtons: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  alertBtn: { flex: 1, textAlign: "center", paddingVertical: 11, fontSize: 15, color: color.blue, fontFamily: font.regular },
  alertAllow: { flex: 1, borderRadius: 0 },
});
