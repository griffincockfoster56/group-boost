import { createHash } from "node:crypto";
import type { ApiCallLog, XApi, XPost } from "./types";

/**
 * A fake X for local dev, tests and App Review demo groups. No network, no cost.
 * Members post at random; other members like/repost/reply with realistic delays.
 * Post ids are snowflake-shaped so the creation time is recoverable from the id.
 */

const EPOCH = 1288834974657n;
const handleIds = new Map<string, string>();
const idHandles = new Map<string, string>();
const lastSearch = new Map<string, number>();
const posts = new Map<string, { authorHandle: string; createdAt: Date; text: string }>();

const SAMPLE_TEXT = [
  "Shipped the new onboarding flow today. Took three rewrites to make it feel obvious.",
  "Hiring our first designer. If you care about the details nobody notices, DM me.",
  "We crossed 10k weekly actives this morning. Small team, no paid ads.",
  "Hot take: most dashboards should be a single number and a sentence.",
  "Wrote up everything we learned migrating off our old queue. Link below.",
  "The best feedback we got this quarter came from a customer support thread.",
  "Launching on Tuesday. Would love your eyes on the landing page.",
];

function hashUnit(...parts: string[]): number {
  const h = createHash("sha256").update(parts.join("|")).digest();
  return h.readUInt32BE(0) / 0xffffffff;
}

/** Display names for the simulated accounts used in demos and screenshots. */
const NAMES: Record<string, string> = {
  mayachen: "Maya Chen",
  devinships: "Devin Okafor",
  priyakapoor: "Priya Kapoor",
  tomasreyes: "Tomás Reyes",
  lenahoff: "Lena Hoffmann",
  samwhit: "Sam Whitfield",
  jblake: "Jordan Blake",
  noorhaddad: "Noor Haddad",
  alexmorgan: "Alex Morgan",
};

export function mockUserId(handle: string): string {
  const key = handle.toLowerCase();
  let id = handleIds.get(key);
  if (!id) {
    // Prefixed so a fake account can never share an id with a real X account.
    id = `mock_${BigInt("0x" + createHash("sha256").update(key).digest("hex").slice(0, 12))}`;
    handleIds.set(key, id);
    idHandles.set(id, key);
  }
  return id;
}

function snowflake(at: Date): string {
  const rand = BigInt(Math.floor(Math.random() * 4_000_000));
  return String(((BigInt(at.getTime()) - EPOCH) << 22n) | rand);
}

export function snowflakeTime(id: string): Date {
  return new Date(Number((BigInt(id) >> 22n) + EPOCH));
}

/** Per (post, member, type): does this member engage, and how many seconds after posting. */
function plannedDelay(postId: string, userId: string, type: string): number | null {
  const rates: Record<string, number> = { like: 0.85, repost: 0.4, reply: 0.2, quote: 0.05 };
  if (hashUnit(postId, userId, type, "p") > rates[type]) return null;
  const meanSec = type === "like" ? 150 : 400;
  return Math.round(-Math.log(Math.max(1e-6, hashUnit(postId, userId, type, "t"))) * meanSec) + 5;
}

function engagers(postId: string, type: string, only?: Set<string>): { userId: string; at: Date }[] {
  const post = posts.get(postId);
  const createdAt = post?.createdAt ?? snowflakeTime(postId);
  const author = post ? mockUserId(post.authorHandle) : undefined;
  const now = Date.now();
  const out: { userId: string; at: Date }[] = [];
  for (const userId of idHandles.keys()) {
    if (userId === author || (only && !only.has(userId))) continue;
    const delay = plannedDelay(postId, userId, type);
    if (delay == null) continue;
    const at = new Date(createdAt.getTime() + delay * 1000);
    if (at.getTime() <= now) out.push({ userId, at });
  }
  return out;
}

/**
 * @param simulated When set (demo groups), only these handles post and engage on
 * their own; real people in the group act only through the app.
 */
export function createMockXApi(log: (call: ApiCallLog) => void, simulated?: readonly string[]): XApi {
  const only = simulated ? new Set(simulated.map(mockUserId)) : undefined;
  const meanPostEverySec = Number(process.env.MOCK_POST_EVERY_SEC ?? 240);
  const logged = <T>(endpoint: string, value: T, count: number): T => {
    log({ endpoint: `mock:${endpoint}`, status: 200, resultCount: count, durationMs: 0 });
    return value;
  };

  return {
    authorizeUrl({ redirectUri, state }) {
      const origin = new URL(redirectUri).origin;
      const qs = new URLSearchParams({ state, redirect_uri: redirectUri });
      return `${origin}/api/auth/x/mock?${qs}`;
    },
    async exchangeCode({ code }) {
      return { accessToken: code, refreshToken: code, expiresAt: new Date(Date.now() + 7200_000), scope: "mock" };
    },
    async refresh(refreshToken) {
      return { accessToken: refreshToken, refreshToken, expiresAt: new Date(Date.now() + 7200_000), scope: "mock" };
    },
    async me(accessToken) {
      const handle = accessToken.replace(/^mock:/, "").replace(/^@/, "");
      return logged("users/me", { id: mockUserId(handle), handle, name: NAMES[handle.toLowerCase()] ?? handle }, 1);
    },
    async searchFrom(handles, { sinceId }) {
      handles.forEach(mockUserId);
      const key = [...handles].sort().join(",");
      const now = Date.now();
      const prev = lastSearch.get(key) ?? now - 1000;
      lastSearch.set(key, now);
      const found: XPost[] = [];
      const p = 1 - Math.exp(-(now - prev) / 1000 / meanPostEverySec);
      const authors = simulated ? handles.filter((h) => simulated.includes(h.toLowerCase())) : handles;
      if (authors.length && Math.random() < p) {
        const authorHandle = authors[Math.floor(Math.random() * authors.length)];
        const createdAt = new Date(now - Math.floor(Math.random() * 4000));
        const id = snowflake(createdAt);
        const text = SAMPLE_TEXT[Math.floor(Math.random() * SAMPLE_TEXT.length)];
        posts.set(id, { authorHandle, createdAt, text });
        found.push({ id, authorId: mockUserId(authorHandle), authorHandle, text, createdAt, conversationId: id, isReply: false, isRetweet: false });
      }
      const filtered = sinceId ? found.filter((f) => BigInt(f.id) > BigInt(sinceId)) : found;
      return logged("search/recent", filtered, filtered.length);
    },
    async likingUsers(postId) {
      const ids = engagers(postId, "like", only).map((e) => e.userId);
      return logged("liking_users", ids, ids.length);
    },
    async repostedBy(postId) {
      const ids = engagers(postId, "repost", only).map((e) => e.userId);
      return logged("retweeted_by", ids, ids.length);
    },
    async quotes(postId) {
      const out = engagers(postId, "quote", only).map((e) => ({
        id: snowflake(e.at),
        authorId: e.userId,
        text: "Worth a read.",
        createdAt: e.at,
        isReply: false,
        isRetweet: false,
      }));
      return logged("quote_tweets", out, out.length);
    },
    async replies(conversationId, sinceId, _fromHandles) {
      const out = engagers(conversationId, "reply", only)
        .map((e) => ({
          id: String(((BigInt(e.at.getTime()) - EPOCH) << 22n) | BigInt(Math.floor(hashUnit(e.userId, conversationId) * 4_000_000))),
          authorId: e.userId,
          text: "Congrats, this is great.",
          createdAt: e.at,
          conversationId,
          isReply: true,
          isRetweet: false,
        }))
        .filter((r) => !sinceId || BigInt(r.id) > BigInt(sinceId));
      return logged("search/recent:replies", out, out.length);
    },
  };
}
