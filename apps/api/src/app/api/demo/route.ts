import { getDb, startDemo } from "@group-boost/core";
import { route } from "@/lib/http";

/** One tap: a demo group on the simulated X plus a demo account for you, already signed in. */
export const POST = route(async () => startDemo(await getDb()));
