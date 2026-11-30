import type { ApiCallLog, XApi, XAppCredentials, XPost, XTokens, XUser } from "./types";
import { X_SCOPES } from "./types";

const API = "https://api.x.com/2";
const AUTHORIZE = "https://x.com/i/oauth2/authorize";
const TOKEN = `${API}/oauth2/token`;
/** Conservative limit for search query length across X API tiers. */
const MAX_QUERY_LEN = 512;
const POST_FIELDS = "created_at,author_id,conversation_id,referenced_tweets,public_metrics";

export class XApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
    endpoint: string,
  ) {
    super(`X API ${status} on ${endpoint}`);
  }
}

type RawPost = {
  id: string;
  text: string;
  author_id: string;
  created_at: string;
  conversation_id?: string;
  referenced_tweets?: { type: "replied_to" | "quoted" | "retweeted"; id: string }[];
  public_metrics?: Record<string, number>;
};

function toPost(raw: RawPost, usernames: Map<string, string>): XPost {
  const refs = raw.referenced_tweets ?? [];
  return {
    id: raw.id,
    authorId: raw.author_id,
    authorHandle: usernames.get(raw.author_id),
    text: raw.text,
    createdAt: new Date(raw.created_at),
    conversationId: raw.conversation_id,
    isReply: refs.some((r) => r.type === "replied_to"),
    isRetweet: refs.some((r) => r.type === "retweeted"),
    publicMetrics: raw.public_metrics,
  };
}

/** Splits handles into OR-groups that fit the search query length limit. */
export function buildFromQueries(handles: string[], includeReplies: boolean, extra = ""): string[] {
  const suffix = ` -is:retweet${includeReplies ? "" : " -is:reply"}${extra}`;
  const queries: string[] = [];
  let current: string[] = [];
  const render = (hs: string[]) => `(${hs.map((h) => `from:${h}`).join(" OR ")})${suffix}`;
  for (const h of handles) {
    const next = [...current, h];
    if (current.length && render(next).length > MAX_QUERY_LEN) {
      queries.push(render(current));
      current = [h];
    } else {
      current = next;
    }
  }
  if (current.length) queries.push(render(current));
  return queries;
}

export function createRealXApi(creds: XAppCredentials, log: (call: ApiCallLog) => void): XApi {
  async function call<T>(endpoint: string, init: RequestInit & { token?: string; count?: (body: T) => number }): Promise<T> {
    const started = Date.now();
    const headers = new Headers(init.headers);
    if (init.token) headers.set("authorization", `Bearer ${init.token}`);
    let status = 0;
    try {
      const res = await fetch(endpoint.startsWith("http") ? endpoint : `${API}${endpoint}`, { ...init, headers });
      status = res.status;
      const body = (await res.json().catch(() => null)) as T;
      const name = endpoint.replace(API, "").split("?")[0].replace(/\/\d+(?=\/|$)/g, "/:id");
      if (!res.ok) {
        log({ endpoint: name, status, resultCount: 0, durationMs: Date.now() - started, response: body, error: `HTTP ${status}` });
        throw new XApiError(status, body, name);
      }
      log({ endpoint: name, status, resultCount: init.count?.(body) ?? 0, durationMs: Date.now() - started, response: body });
      return body;
    } catch (err) {
      if (err instanceof XApiError) throw err;
      log({ endpoint, status, resultCount: 0, durationMs: Date.now() - started, error: String(err) });
      throw err;
    }
  }

  async function tokenRequest(form: Record<string, string>): Promise<XTokens> {
    const headers: Record<string, string> = { "content-type": "application/x-www-form-urlencoded" };
    if (creds.clientSecret) {
      headers.authorization = `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64")}`;
    }
    const body = await call<{ access_token: string; refresh_token?: string; expires_in?: number; scope?: string }>(TOKEN, {
      method: "POST",
      headers,
      body: new URLSearchParams({ client_id: creds.clientId, ...form }),
    });
    return {
      accessToken: body.access_token,
      refreshToken: body.refresh_token,
      expiresAt: body.expires_in ? new Date(Date.now() + body.expires_in * 1000) : undefined,
      scope: body.scope,
    };
  }

  async function paginateIds(path: string, token: string, maxPages = 10): Promise<string[]> {
    const ids: string[] = [];
    let next: string | undefined;
    for (let page = 0; page < maxPages; page++) {
      const qs = new URLSearchParams({ max_results: "100" });
      if (next) qs.set("pagination_token", next);
      const body = await call<{ data?: { id: string }[]; meta?: { next_token?: string } }>(`${path}?${qs}`, {
        token,
        count: (b) => b.data?.length ?? 0,
      });
      ids.push(...(body.data ?? []).map((u) => u.id));
      next = body.meta?.next_token;
      if (!next) break;
    }
    return ids;
  }

  async function search(query: string, sinceId?: string): Promise<XPost[]> {
    const out: XPost[] = [];
    let next: string | undefined;
    for (let page = 0; page < 5; page++) {
      const qs = new URLSearchParams({
        query,
        max_results: "100",
        "tweet.fields": POST_FIELDS,
        expansions: "author_id",
        "user.fields": "username",
      });
      if (sinceId) qs.set("since_id", sinceId);
      if (next) qs.set("next_token", next);
      const body = await call<{ data?: RawPost[]; includes?: { users?: { id: string; username: string }[] }; meta?: { next_token?: string } }>(
        `/tweets/search/recent?${qs}`,
        { token: creds.bearerToken, count: (b) => b.data?.length ?? 0 },
      );
      const usernames = new Map((body.includes?.users ?? []).map((u) => [u.id, u.username]));
      out.push(...(body.data ?? []).map((p) => toPost(p, usernames)));
      next = body.meta?.next_token;
      if (!next) break;
    }
    return out;
  }

  return {
    authorizeUrl({ redirectUri, state, codeChallenge }) {
      const qs = new URLSearchParams({
        response_type: "code",
        client_id: creds.clientId,
        redirect_uri: redirectUri,
        scope: X_SCOPES.join(" "),
        state,
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
      });
      return `${AUTHORIZE}?${qs}`;
    },
    exchangeCode({ code, redirectUri, codeVerifier }) {
      return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri, code_verifier: codeVerifier });
    },
    refresh(refreshToken) {
      return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
    },
    async me(accessToken): Promise<XUser> {
      const body = await call<{ data: { id: string; username: string; name?: string; profile_image_url?: string } }>(
        "/users/me?user.fields=profile_image_url,name,username",
        { token: accessToken, count: () => 1 },
      );
      return { id: body.data.id, handle: body.data.username, name: body.data.name, avatarUrl: body.data.profile_image_url };
    },
    async searchFrom(handles, { sinceId, includeReplies }) {
      if (!handles.length) return [];
      const results = await Promise.all(buildFromQueries(handles, includeReplies).map((q) => search(q, sinceId)));
      return results.flat().filter((p) => !p.isRetweet);
    },
    likingUsers(postId, authorAccessToken) {
      // One page only: likers are billed per user returned, and members boosting show up among the most recent.
      return paginateIds(`/tweets/${postId}/liking_users`, authorAccessToken, 1);
    },
    repostedBy(postId) {
      return paginateIds(`/tweets/${postId}/retweeted_by`, creds.bearerToken, 1);
    },
    async quotes(postId) {
      const qs = new URLSearchParams({ max_results: "100", "tweet.fields": POST_FIELDS });
      const body = await call<{ data?: RawPost[] }>(`/tweets/${postId}/quote_tweets?${qs}`, {
        token: creds.bearerToken,
        count: (b) => b.data?.length ?? 0,
      });
      return (body.data ?? []).map((p) => toPost(p, new Map()));
    },
    async replies(conversationId, sinceId, fromHandles) {
      if (!fromHandles.length) return [];
      const queries = buildFromQueries(fromHandles, true, ` conversation_id:${conversationId} is:reply`);
      return (await Promise.all(queries.map((q) => search(q, sinceId)))).flat();
    },
  };
}
