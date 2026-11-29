import { vapidPublicKey } from "@group-boost/core";
import { route } from "@/lib/http";

/** Public key the web app needs to subscribe to Web Push. */
export const GET = route(async () => ({ publicKey: vapidPublicKey() }));
