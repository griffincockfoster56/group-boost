import { Linking } from "react-native";

/** Opens a post in the X app if installed, else the browser. */
export async function openPost(xPostId: string, url: string) {
  const app = `twitter://status?id=${xPostId}`;
  if (await Linking.canOpenURL(app).catch(() => false)) return Linking.openURL(app);
  return Linking.openURL(url);
}

/**
 * Boost a post: open it in X so you can like and reply. Demo posts aren't on X,
 * so in a demo group the boost is recorded straight away instead.
 */
export async function boostPost(opts: { demo?: boolean; groupId: string; postId: string; xPostId: string; url: string; token: string | null }) {
  if (opts.demo) {
    const { api } = await import("./api");
    await api(`/api/groups/${opts.groupId}/posts/${opts.postId}/demo-boost`, { token: opts.token, method: "POST", body: {} });
    return;
  }
  await openPost(opts.xPostId, opts.url);
}
