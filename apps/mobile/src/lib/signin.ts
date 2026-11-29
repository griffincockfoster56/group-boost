import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { API_URL } from "./api";

/**
 * Sign in with X through the group's own X app. The API redirects back with
 * ?session=...&group=...
 * - iOS: an auth session captures groupboost://auth and returns here.
 * - Web: a full-page redirect (popups don't survive in a home-screen web app);
 *   the /auth route finishes sign-in, so this resolves to null.
 */
export async function signInWithX(params: { invite?: string; setup?: string }): Promise<{ session: string; groupId: string } | null> {
  const returnTo = Platform.OS === "web" ? `${window.location.origin}/auth` : Linking.createURL("auth");
  const qs = new URLSearchParams({ return: returnTo });
  if (params.invite) qs.set("invite", params.invite);
  if (params.setup) qs.set("setup", params.setup);
  const url = `${API_URL}/api/auth/x/start?${qs}`;

  if (Platform.OS === "web") {
    window.location.assign(url);
    return null;
  }
  const result = await WebBrowser.openAuthSessionAsync(url, returnTo);
  if (result.type !== "success") return null;
  const { queryParams } = Linking.parse(result.url);
  const session = queryParams?.session;
  const groupId = queryParams?.group;
  if (typeof session !== "string" || typeof groupId !== "string") return null;
  return { session, groupId };
}
