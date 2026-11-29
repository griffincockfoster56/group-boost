import { exportGroup } from "@group-boost/core";
import { authed, route } from "@/lib/http";

/** Every raw post, engagement and notification recorded for the group (admin). */
export const GET = route(async (req, ctx: RouteContext<"/api/groups/[id]/export">) => {
  const { db, user } = await authed(req);
  const { id } = await ctx.params;
  return exportGroup(db, id, user.id);
});
