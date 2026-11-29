import { findGroupByInvite, getDb } from "@group-boost/core";
import { route } from "@/lib/http";

export const GET = route(async (req) => {
  const code = new URL(req.url).searchParams.get("code") ?? "";
  const { public: group } = await findGroupByInvite(await getDb(), code);
  return { group: { name: group.name, memberCount: group.memberCount, inviteCode: group.inviteCode } };
});
