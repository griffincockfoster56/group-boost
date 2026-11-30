import { Linking } from "react-native";

/** Opens a post in the X app if installed, else the browser. */
export async function openPost(xPostId: string, url: string) {
  const app = `twitter://status?id=${xPostId}`;
  if (await Linking.canOpenURL(app).catch(() => false)) return Linking.openURL(app);
  return Linking.openURL(url);
}

/**
 * Boost a post: open it in X so you can like and reply. In a demo group the
 * boost is recorded straight away, then a real sample post opens on X.
 */
export async function boostPost(opts: { demo?: boolean; groupId: string; postId: string; xPostId: string; url: string; token: string | null }) {
  if (opts.demo) {
    const { api } = await import("./api");
    await api(`/api/groups/${opts.groupId}/posts/${opts.postId}/demo-boost`, { token: opts.token, method: "POST", body: {} });
    await openPost(DEMO_SAMPLE_POST.xPostId, DEMO_SAMPLE_POST.url);
    return;
  }
  await openPost(opts.xPostId, opts.url);
}

/**
 * Demo posts only exist inside Group Boost, so the demo opens a real public post
 * instead, to show what boosting on X feels like: Jack Dorsey's first tweet.
 */
export const DEMO_SAMPLE_POST = { xPostId: "20", url: "https://x.com/jack/status/20" } as const;
