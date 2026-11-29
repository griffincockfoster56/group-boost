import { demoBoost } from "@group-boost/core";
import { authed, route } from "@/lib/http";

/** Demo groups only: records a like and repost from the app, since demo posts aren't on X. */
export const POST = route(async (req, ctx: RouteContext<"/api/groups/[id]/posts/[postId]/demo-boost">) => {
  const { db, user } = await authed(req);
  const { id, postId } = await ctx.params;
  return demoBoost(db, id, postId, user.id);
});
