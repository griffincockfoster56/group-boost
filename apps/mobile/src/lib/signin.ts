import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { API_URL } from "./api";

/**
 * Sign in with X through the group's own X app. The API redirects back to
 * groupboost://auth?session=...&group=... which the auth session captures.
 */
export async function signInWithX(params: { invite?: string; setup?: string }): Promise<{ session: string; groupId: string } | null> {
  const returnTo = Linking.createURL("auth");
  const qs = new URLSearchParams({ return: returnTo });
  if (params.invite) qs.set("invite", params.invite);
  if (params.setup) qs.set("setup", params.setup);
  const result = await WebBrowser.openAuthSessionAsync(`${API_URL}/api/auth/x/start?${qs}`, returnTo);
  if (result.type !== "success") return null;
  const { queryParams } = Linking.parse(result.url);
  const session = queryParams?.session;
  const groupId = queryParams?.group;
  if (typeof session !== "string" || typeof groupId !== "string") return null;
  return { session, groupId };
}
