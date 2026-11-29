import { getDb, signOut } from "@group-boost/core";
import { bearer, route } from "@/lib/http";

export const POST = route(async (req) => {
  const token = bearer(req);
  if (token) await signOut(await getDb(), token);
  return { ok: true };
});
