import { feed } from "@group-boost/core";
import { authed, route } from "@/lib/http";

export const GET = route(async (req, ctx: RouteContext<"/api/groups/[id]/feed">) => {
  const { db, user } = await authed(req);
  const { id } = await ctx.params;
  return { posts: await feed(db, id, user.id) };
});
