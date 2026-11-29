import { registerDevice } from "@group-boost/core";
import { z } from "zod";
import { authed, route } from "@/lib/http";

const input = z.object({ pushToken: z.string().min(10), platform: z.string().optional() });

export const POST = route(async (req) => {
  const { db, user } = await authed(req);
  const { pushToken, platform } = input.parse(await req.json());
  await registerDevice(db, user.id, pushToken, platform);
  return { ok: true };
});
