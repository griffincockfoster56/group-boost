import { nextCheckDelaySec } from "./scoring";

/**
 * X API pay-per-use prices (USD), as published in November 2026. X bills per
 * item returned, not per request, and an item fetched again within the same UTC
 * day is charged once. Check docs.x.com before relying on these.
 */
export const X_PRICES = {
  postRead: 0.005,
  userRead: 0.01,
  asOf: "November 2026",
} as const;

/** X rate limits per app per 15 minutes for the endpoints the poller leans on. */
export const X_LIMITS = { searchPer15Min: 450, likingUsersPer15MinPerUser: 75 } as const;

export type CostAssumptions = {
  members: number;
  postsPerMemberPerDay: number;
  /** Average likers per post that X returns (capped at 100 per check). */
  likersPerPost: number;
  repostersPerPost: number;
  memberRepliesPerPost: number;
};

export type CostEstimate = {
  monthlyUsd: number;
  perPostUsd: number;
  postsPerMonth: number;
  breakdown: { label: string; usd: number }[];
  searchRequestsPer15Min: number;
  overSearchLimit: boolean;
  assumptions: CostAssumptions;
};

/**
 * What a group's admin should expect to pay X per month. Watching for posts is
 * nearly free because empty checks return nothing; the cost is reading each new
 * post once plus the people who engaged with it.
 */
export function estimateMonthlyCost(a: CostAssumptions, pollIntervalSec: number): CostEstimate {
  const postsPerMonth = Math.round(a.members * a.postsPerMemberPerDay * 30);
  // Each new post is returned by search once; the same likers repeat across checks
  // within a UTC day and are only billed once, so count each engager once per post.
  const perPost =
    X_PRICES.postRead +
    a.likersPerPost * X_PRICES.userRead +
    a.repostersPerPost * X_PRICES.userRead +
    a.memberRepliesPerPost * X_PRICES.postRead;
  const breakdown = [
    { label: "Reading new posts", usd: postsPerMonth * X_PRICES.postRead },
    { label: "Who liked them", usd: postsPerMonth * a.likersPerPost * X_PRICES.userRead },
    { label: "Who reposted them", usd: postsPerMonth * a.repostersPerPost * X_PRICES.userRead },
    { label: "Member replies", usd: postsPerMonth * a.memberRepliesPerPost * X_PRICES.postRead },
  ];
  const queriesPerPoll = Math.max(1, Math.ceil(a.members / 20));
  const searchRequestsPer15Min = Math.round((900 / pollIntervalSec) * queriesPerPoll);
  return {
    monthlyUsd: round2(postsPerMonth * perPost),
    perPostUsd: round3(perPost),
    postsPerMonth,
    breakdown: breakdown.map((b) => ({ ...b, usd: round2(b.usd) })),
    searchRequestsPer15Min,
    overSearchLimit: searchRequestsPer15Min > X_LIMITS.searchPer15Min,
    assumptions: a,
  };
}

/** Defaults for a group with no history yet: small accounts boosting each other. */
export function defaultAssumptions(members: number): CostAssumptions {
  return {
    members,
    postsPerMemberPerDay: 2,
    likersPerPost: Math.max(10, members * 2),
    repostersPerPost: Math.max(2, Math.round(members / 2)),
    memberRepliesPerPost: Math.max(1, Math.round(members / 4)),
  };
}

/**
 * Upper bound on what the last 30 days cost, from the api_calls log. It ignores
 * X's same-day deduplication, so the real bill is usually lower.
 */
export function spendFromUsage(usage: { endpoint: string; results: number }[]): { usd: number; postsRead: number; usersRead: number } {
  let postsRead = 0;
  let usersRead = 0;
  for (const u of usage) {
    if (u.endpoint.startsWith("mock:")) continue;
    if (u.endpoint.includes("liking_users") || u.endpoint.includes("retweeted_by") || u.endpoint.startsWith("/users")) usersRead += u.results;
    else if (u.endpoint.startsWith("/tweets")) postsRead += u.results;
  }
  return { usd: round2(postsRead * X_PRICES.postRead + usersRead * X_PRICES.userRead), postsRead, usersRead };
}

/** How many engagement checks one post gets over its 48 hours of tracking. */
export function checksPerPost(pollIntervalSec: number): number {
  let n = 0;
  for (let age = 0; ; n++) {
    const d = nextCheckDelaySec(age, pollIntervalSec);
    if (d == null) return n;
    age += d;
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const round3 = (n: number) => Math.round(n * 1000) / 1000;
