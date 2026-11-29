import { createDemoGroup, getDb } from "@group-boost/core";
import { route } from "@/lib/http";

/** Creates a demo group on the fake X with five simulated members. Returns a setup token for sign-in. */
export const POST = route(async () => createDemoGroup(await getDb()));
