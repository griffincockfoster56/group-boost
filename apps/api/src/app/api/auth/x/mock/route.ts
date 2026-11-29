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
<title>Mock sign in</title>
<style>body{font:16px -apple-system,system-ui,sans-serif;background:#000;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0}
form{width:min(320px,90vw)}p{color:#8b8f94}input,button{width:100%;box-sizing:border-box;font:inherit;padding:14px 16px;border-radius:999px;border:1px solid #2f3336;background:#0b0b0b;color:#fff;margin-top:10px}
button{background:#1DA1F2;border:0;font-weight:600}</style>
<form><h1>Mock X</h1><p>Development only. Sign in as any handle.</p>
<input type="hidden" name="state" value="${esc(state)}"><input type="hidden" name="redirect_uri" value="${esc(redirectUri)}">
<input name="handle" placeholder="@handle" autofocus autocapitalize="none" required><button>Continue</button></form>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
