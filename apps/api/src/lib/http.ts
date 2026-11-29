import { getDb, HttpError, userForSession, type Db } from "@group-boost/core";
import { ZodError } from "zod";

type Handler<C> = (req: Request, ctx: C) => Promise<unknown>;

/** Wraps a route handler: JSON responses, HttpError → status, zod errors → 400. */
export function route<C>(fn: Handler<C>) {
  return async (req: Request, ctx: C) => {
    try {
      const out = await fn(req, ctx);
      if (out instanceof Response) return out;
      return Response.json(out ?? { ok: true });
    } catch (err) {
      if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
      if (err instanceof ZodError) return Response.json({ error: "Invalid input", issues: err.issues }, { status: 400 });
      console.error(err);
      return Response.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}

export function bearer(req: Request): string | null {
  const h = req.headers.get("authorization");
  return h?.startsWith("Bearer ") ? h.slice(7) : null;
}

export async function authed(req: Request): Promise<{ db: Db; user: Awaited<ReturnType<typeof userForSession>> }> {
  const db = await getDb();
  return { db, user: await userForSession(db, bearer(req)) };
}

export function origin(req: Request): string {
  const url = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;
  return `${proto}://${host}`;
}

/** Where sign-in may send the session token back to: the app's scheme, Expo Go in dev, or this site. */
export function isAllowedReturn(returnTo: string, selfOrigin: string): boolean {
  try {
    const u = new URL(returnTo);
    if (u.protocol === "groupboost:") return true;
    if (process.env.NODE_ENV !== "production" && (u.protocol === "exp:" || u.hostname === "localhost")) return true;
    const webApp = process.env.APP_WEB_URL ? new URL(process.env.APP_WEB_URL).origin : null;
    return u.origin === selfOrigin || u.origin === webApp;
  } catch {
    return false;
  }
}
