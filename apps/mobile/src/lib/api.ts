export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, opts: { token?: string | null; method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: {
      ...(opts.body ? { "content-type": "application/json" } : {}),
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

// ---- Response shapes (mirror packages/core/src/service.ts) ----

export type Group = { id: string; name: string; inviteCode: string; memberCount: number; pollIntervalSec: number; role: "admin" | "member"; demo?: boolean };
export type Me = { user: { id: string; handle: string; name: string | null; avatarUrl: string | null }; groups: Group[] };
export type EngagementType = "like" | "repost" | "reply" | "quote";

export type FeedPost = {
  id: string;
  xPostId: string;
  url: string;
  author: { userId: string; handle: string; name: string | null; avatarUrl: string | null } | null;
  text: string;
  postedAt: string;
  mine: boolean;
  myEngagement: EngagementType[];
  boosters: number;
  eligible: number;
};

export type PostDetail = {
  id: string;
  xPostId: string;
  url: string;
  author: { userId: string; handle: string; name: string | null } | null;
  text: string;
  postedAt: string;
  lastCheckedAt: string | null;
  tracking: boolean;
  members: {
    userId: string;
    handle: string;
    name: string | null;
    firstResponseSec: number | null;
    engagements: { type: EngagementType; latencySec: number; exact: boolean; gone: boolean }[];
  }[];
};

export type LeaderRow = {
  rank: number;
  userId: string;
  handle?: string;
  name?: string | null;
  score: number;
  points: number;
  participation: number;
  eligiblePosts: number;
  engagedPosts: number;
  counts: Record<EngagementType, number>;
  medianResponseSec: number | null;
  postsAuthored: number;
  boostReceivedRate: number | null;
};
export type Leaderboard = { days: number; posts: number; rows: LeaderRow[] };

export type GroupSettings = Group & {
  paused: boolean;
  settings: { weights: Record<EngagementType, number>; speedWindowSec: number; includeReplies: boolean; rawRetentionDays: number };
  x: { clientId: string; hasClientSecret: boolean; hasBearerToken: boolean } | null;
  estimate: { search: number; engagement: number; total: number; checksPerPost: number };
  usageLast30Days: { endpoint: string; calls: number; results: number }[] | null;
  members: { userId: string; handle: string; name: string | null; role: "admin" | "member"; joinedAt: string }[];
};
