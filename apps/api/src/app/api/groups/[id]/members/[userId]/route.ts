import { removeMember } from "@group-boost/core";
import { authed, route } from "@/lib/http";

/** Admin removes a member, or a member leaves (userId = self). */
export const DELETE = route(async (req, ctx: RouteContext<"/api/groups/[id]/members/[userId]">) => {
  const { db, user } = await authed(req);
  const { id, userId } = await ctx.params;
  return removeMember(db, id, user.id, userId);
});
