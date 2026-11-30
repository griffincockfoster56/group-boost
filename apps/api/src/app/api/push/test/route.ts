import { sendTestPush } from "@group-boost/core";
import { authed, route } from "@/lib/http";

/** Sends a test notification to all of the signed-in user's devices. */
export const POST = route(async (req) => {
  const { db, user } = await authed(req);
  return sendTestPush(db, user.id);
});
