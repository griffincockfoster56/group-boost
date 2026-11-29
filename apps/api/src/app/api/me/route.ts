import { myGroups } from "@group-boost/core";
import { authed, route } from "@/lib/http";

export const GET = route(async (req) => {
  const { db, user } = await authed(req);
  return {
    user: { id: user.id, handle: user.handle, name: user.name, avatarUrl: user.avatarUrl },
    groups: await myGroups(db, user.id),
  };
});
