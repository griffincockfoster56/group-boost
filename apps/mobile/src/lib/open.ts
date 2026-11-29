import { Linking } from "react-native";

/** Opens a post in the X app if installed, else the browser. */
export async function openPost(xPostId: string, url: string) {
  const app = `twitter://status?id=${xPostId}`;
  if (await Linking.canOpenURL(app).catch(() => false)) return Linking.openURL(app);
  return Linking.openURL(url);
}
