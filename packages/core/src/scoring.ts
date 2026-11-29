import type { EngagementType, GroupSettings } from "./db/schema";

export type ScorePost = { id: string; authorUserId: string; postedAt: Date };
export type ScoreEngagement = { postId: string; userId: string; type: EngagementType; latencySec: number; gone?: boolean };
export type ScoreMember = { userId: string; joinedAt: Date };

export type MemberScore = {
  userId: string;
  score: number;
  points: number;
  /** Share of other members' posts (since joining) this member engaged with at all. */
  participation: number;
  eligiblePosts: number;
  engagedPosts: number;
  counts: Record<EngagementType, number>;
  /** Median seconds from post to this member's first engagement on it. */
  medianResponseSec: number | null;
  postsAuthored: number;
  /** Average share of the group that engaged with this member's posts. */
  boostReceivedRate: number | null;
};

export function speedBonus(latencySec: number, windowSec: number): number {
  if (windowSec <= 0) return 0;
  return Math.max(0, 1 - Math.max(0, latencySec) / windowSec);
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

/**
 * Default scoring. Pure: derived entirely from raw posts + engagements, so any
 * formula change can be recomputed over full history.
 *
 *   points  = Σ over engagements: weight[type] × (1 + speedBonus(latency))
 *   score   = points × participation
 */
export function computeScores(
  posts: ScorePost[],
  engagements: ScoreEngagement[],
  members: ScoreMember[],
  settings: Pick<GroupSettings, "weights" | "speedWindowSec">,
): MemberScore[] {
  const live = engagements.filter((e) => !e.gone);
  const byUser = new Map<string, ScoreEngagement[]>();
  for (const e of live) byUser.set(e.userId, [...(byUser.get(e.userId) ?? []), e]);
  const memberIds = new Set(members.map((m) => m.userId));

  const scores = members.map((m): MemberScore => {
    const eligible = posts.filter((p) => p.authorUserId !== m.userId && p.postedAt >= m.joinedAt);
    const eligibleIds = new Set(eligible.map((p) => p.id));
    const mine = (byUser.get(m.userId) ?? []).filter((e) => eligibleIds.has(e.postId));

    const counts: Record<EngagementType, number> = { like: 0, repost: 0, reply: 0, quote: 0 };
    let points = 0;
    const firstByPost = new Map<string, number>();
    for (const e of mine) {
      counts[e.type]++;
      points += settings.weights[e.type] * (1 + speedBonus(e.latencySec, settings.speedWindowSec));
      firstByPost.set(e.postId, Math.min(firstByPost.get(e.postId) ?? Infinity, e.latencySec));
    }
    const participation = eligible.length ? firstByPost.size / eligible.length : 0;

    const authored = posts.filter((p) => p.authorUserId === m.userId);
    const rates = authored.map((p) => {
      const others = members.filter((o) => o.userId !== m.userId && o.joinedAt <= p.postedAt);
      if (!others.length) return null;
      const engaged = new Set(live.filter((e) => e.postId === p.id && memberIds.has(e.userId)).map((e) => e.userId));
      return engaged.size / others.length;
    }).filter((r): r is number => r != null);

    return {
      userId: m.userId,
      score: Math.round(points * participation * 10) / 10,
      points: Math.round(points * 10) / 10,
      participation,
      eligiblePosts: eligible.length,
      engagedPosts: firstByPost.size,
      counts,
      medianResponseSec: median([...firstByPost.values()]),
      postsAuthored: authored.length,
      boostReceivedRate: rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null,
    };
  });

  return scores.sort((a, b) => b.score - a.score);
}

/** How often to re-check a post for new engagement, by age. Likes have no timestamp, so early checks set speed precision. */
export function nextCheckDelaySec(ageSec: number, pollIntervalSec: number): number | null {
  if (ageSec < 10 * 60) return Math.max(pollIntervalSec, 30);
  if (ageSec < 60 * 60) return 120;
  if (ageSec < 6 * 3600) return 15 * 60;
  if (ageSec < 48 * 3600) return 3600;
  return null;
}

/** Rough monthly X API request count for a group, for the admin settings screen. */
export function estimateMonthlyRequests(opts: { members: number; pollIntervalSec: number; postsPerMemberPerDay: number }) {
  const searchCallsPerPoll = Math.max(1, Math.ceil(opts.members / 20));
  const search = Math.round(((30 * 86400) / opts.pollIntervalSec) * searchCallsPerPoll);
  let checksPerPost = 0;
  for (let age = 0; ; ) {
    const d = nextCheckDelaySec(age, opts.pollIntervalSec);
    if (d == null) break;
    checksPerPost++;
    age += d;
  }
  const postsPerMonth = opts.members * opts.postsPerMemberPerDay * 30;
  const engagement = Math.round(postsPerMonth * checksPerPost * 4);
  return { search, engagement, total: search + engagement, checksPerPost };
}
