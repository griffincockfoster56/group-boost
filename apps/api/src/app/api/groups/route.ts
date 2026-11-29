import { createGroup, createGroupInput, getDb } from "@group-boost/core";
import { route } from "@/lib/http";

/** Create a group with the group's own X app credentials. Returns a one-time setup token for the admin's sign-in. */
export const POST = route(async (req) => {
  const input = createGroupInput.parse(await req.json());
  return createGroup(await getDb(), input);
});
