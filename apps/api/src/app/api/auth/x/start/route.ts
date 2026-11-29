import { getDb, HttpError, startSignIn } from "@group-boost/core";
import { isAllowedReturn, origin, route } from "@/lib/http";

/**
 * Begins Sign in with X through the group's own X app.
 * ?invite=CODE (join) or ?setup=TOKEN (first admin), and ?return=groupboost://auth
 */
export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams;
  const self = origin(req);
  const returnTo = q.get("return") ?? "groupboost://auth";
  if (!isAllowedReturn(returnTo, self)) throw new HttpError(400, "Invalid return URL");
  const url = await startSignIn(await getDb(), {
    origin: self,
    inviteCode: q.get("invite") ?? undefined,
    setupToken: q.get("setup") ?? undefined,
    returnTo,
  });
  return Response.redirect(url, 302);
});
