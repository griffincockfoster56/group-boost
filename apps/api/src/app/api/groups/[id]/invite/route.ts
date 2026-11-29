import { rotateInvite } from "@group-boost/core";
import { authed, route } from "@/lib/http";

/** Rotate the invite code (admin). Old links stop working. */
export const POST = route(async (req, ctx: RouteContext<"/api/groups/[id]/invite">) => {
  const { db, user } = await authed(req);
  const { id } = await ctx.params;
  return rotateInvite(db, id, user.id);
});
