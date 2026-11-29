import { groupSettings, settingsInput, updateGroupSettings } from "@group-boost/core";
import { authed, route } from "@/lib/http";

export const GET = route(async (req, ctx: RouteContext<"/api/groups/[id]/settings">) => {
  const { db, user } = await authed(req);
  const { id } = await ctx.params;
  return groupSettings(db, id, user.id);
});

export const PATCH = route(async (req, ctx: RouteContext<"/api/groups/[id]/settings">) => {
  const { db, user } = await authed(req);
  const { id } = await ctx.params;
  return updateGroupSettings(db, id, user.id, settingsInput.parse(await req.json()));
});
