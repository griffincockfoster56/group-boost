import { Image, type ImageSourcePropType, StyleSheet, Text, View } from "react-native";
import { color, font, radius, space } from "@/lib/theme";
import { T } from "./ui";

const STEPS: { title: string; body: string; image: ImageSourcePropType; banner?: boolean }[] = [
  {
    title: "Start a group, or join one with a code",
    body: "The admin connects the group's own X developer app. Everyone else joins with an invite code and signs in with X.",
    image: require("../../assets/walkthrough/join.jpg"),
  },
  {
    title: "Get a ping the second someone posts",
    body: "Group Boost watches everyone's X account every few seconds. When a member posts, the rest of the group gets a notification.",
    image: require("../../assets/walkthrough/feed.jpg"),
    banner: true,
  },
  {
    title: "Boost while it's fresh",
    body: "Tap the notification to open the post in X. Like, reply or repost. Group Boost sees it and records how fast you showed up.",
    image: require("../../assets/walkthrough/post.jpg"),
  },
  {
    title: "See who shows up",
    body: "Everyone gets a score from how often and how fast they boost. Likes, reposts, replies and quotes all count, and speed doubles the points.",
    image: require("../../assets/walkthrough/leaderboard.jpg"),
  },
  {
    title: "Your group pays its own way",
    body: "The admin's own X developer account pays for what the app reads. A 10-person group posting twice a day runs about $160 a month at X's current prices, and the app shows your group's estimate up front.",
    image: require("../../assets/walkthrough/cost.jpg"),
  },
];

/** A notification banner drawn over the feed screenshot. */
function Banner() {
  return (
    <View style={st.banner}>
      <Image source={require("../../assets/images/icon.png")} style={{ width: 34, height: 34, borderRadius: 8 }} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={st.bannerTitle}>@mayachen just posted</Text>
          <Text style={st.bannerTime}>now</Text>
        </View>
        <Text numberOfLines={2} style={st.bannerBody}>We just crossed 10,000 paying teams. Two years ago it was me and a laptop.</Text>
      </View>
    </View>
  );
}

/** The scroll-down tour on the welcome screen, using real screenshots of the app. */
export function Walkthrough() {
  return (
    <View style={{ gap: space.xxl * 2 }}>
      <View style={{ gap: space.sm }}>
        <T v="small" muted>How it works</T>
        <T v="hero">Five steps. No spreadsheets, no group chat pings.</T>
      </View>
      {STEPS.map((s, i) => (
        <View key={s.title} style={{ gap: space.lg }}>
          <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
            <View style={st.num}><Text style={st.numText}>{i + 1}</Text></View>
            <View style={{ flex: 1, gap: 6 }}>
              <T v="title" style={{ fontSize: 24, lineHeight: 28 }}>{s.title}</T>
              <T muted>{s.body}</T>
            </View>
          </View>
          <View style={st.phone}>
            <Image source={s.image} style={st.shot} resizeMode="cover" />
            {s.banner ? <Banner /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  num: { width: 30, height: 30, borderRadius: 15, backgroundColor: color.text, alignItems: "center", justifyContent: "center", marginTop: 2 },
  numText: { color: color.onDark, fontFamily: font.medium, fontSize: 14 },
  phone: { alignSelf: "center", width: "86%", maxWidth: 330, aspectRatio: 390 / 700, borderRadius: 36, overflow: "hidden", backgroundColor: color.card, borderWidth: 6, borderColor: color.text },
  shot: { width: "100%", height: "100%" },
  banner: { position: "absolute", top: 12, left: 10, right: 10, flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: radius.md, backgroundColor: "rgba(255,255,255,0.94)", shadowColor: "#0c1016", shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  bannerTitle: { fontFamily: font.medium, fontSize: 13, color: color.text },
  bannerTime: { fontFamily: font.regular, fontSize: 12, color: color.muted },
  bannerBody: { fontFamily: font.regular, fontSize: 13, lineHeight: 17, color: color.text },
});
