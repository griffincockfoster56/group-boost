import { postDetail } from "@group-boost/core";
import { authed, route } from "@/lib/http";

export const GET = route(async (req, ctx: RouteContext<"/api/groups/[id]/posts/[postId]">) => {
  const { db, user } = await authed(req);
  const { id, postId } = await ctx.params;
  return postDetail(db, id, postId, user.id);
});
