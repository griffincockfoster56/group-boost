import { leaderboard } from "@group-boost/core";
import { authed, route } from "@/lib/http";

export const GET = route(async (req, ctx: RouteContext<"/api/groups/[id]/leaderboard">) => {
  const { db, user } = await authed(req);
  const { id } = await ctx.params;
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get("days") ?? 30)));
  return leaderboard(db, id, user.id, days);
});
