import { completeSignIn, getDb, HttpError } from "@group-boost/core";
import { origin } from "@/lib/http";

function back(returnTo: string, params: Record<string, string>) {
  const url = new URL(returnTo);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return Response.redirect(url.toString(), 302);
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const state = q.get("state");
  const code = q.get("code");
  if (!state || !code) {
    return new Response(`Sign in was cancelled${q.get("error") ? `: ${q.get("error")}` : ""}. You can close this window.`, { status: 400 });
  }
  try {
    const { sessionToken, groupId, returnTo } = await completeSignIn(await getDb(), { origin: origin(req), state, code });
    return back(returnTo, { session: sessionToken, group: groupId });
  } catch (err) {
    const message = err instanceof HttpError ? err.message : "Sign in failed";
    if (!(err instanceof HttpError)) console.error(err);
    return new Response(`${message}. You can close this window and try again.`, { status: 400 });
  }
}
