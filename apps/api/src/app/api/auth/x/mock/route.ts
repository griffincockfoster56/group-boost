/**
 * Stand-in for X's consent screen when a group uses the mock X (local dev, demo groups).
 * Pick any handle; you'll be signed in as that account.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const state = q.get("state") ?? "";
  const redirectUri = q.get("redirect_uri") ?? "";
  const handle = q.get("handle")?.replace(/^@/, "").trim();
  if (handle) {
    const url = new URL(redirectUri);
    url.searchParams.set("state", state);
    url.searchParams.set("code", `mock:${handle}`);
    return Response.redirect(url.toString(), 302);
  }
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Demo sign in</title>
<style>body{font:16px -apple-system,system-ui,sans-serif;background:#eff1f2;color:#0c1016;display:grid;place-items:center;min-height:100vh;margin:0}
form{width:min(320px,90vw)}p{color:#6e7479}h1{font-weight:500;letter-spacing:-.03em}input,button{width:100%;box-sizing:border-box;font:inherit;padding:14px 16px;border-radius:999px;border:0;background:#fff;color:#0c1016;margin-top:10px}
button{background:#0c1016;color:#fff;border:0;font-weight:500;cursor:pointer}</style>
<form><h1>Demo sign in</h1><p>This group runs on a simulated X. Pick any handle to sign in as.</p>
<input type="hidden" name="state" value="${esc(state)}"><input type="hidden" name="redirect_uri" value="${esc(redirectUri)}">
<input name="handle" placeholder="@handle" autofocus autocapitalize="none" required><button>Continue</button></form>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
