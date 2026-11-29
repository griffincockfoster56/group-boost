import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../src/db/schema";
import { computeScores, estimateMonthlyRequests, speedBonus } from "../src/scoring";
import { buildFromQueries } from "../src/x/real";

const t0 = new Date("2026-11-01T12:00:00Z");
const members = ["a", "b", "c"].map((userId) => ({ userId, joinedAt: new Date("2026-10-01") }));

describe("scoring", () => {
  it("speed bonus decays linearly to zero", () => {
    expect(speedBonus(0, 3600)).toBe(1);
    expect(speedBonus(1800, 3600)).toBe(0.5);
    expect(speedBonus(7200, 3600)).toBe(0);
  });

  it("rewards faster and broader boosting", () => {
    const posts = [
      { id: "p1", authorUserId: "a", postedAt: t0 },
      { id: "p2", authorUserId: "a", postedAt: t0 },
    ];
    const scores = computeScores(
      posts,
      [
        { postId: "p1", userId: "b", type: "like", latencySec: 60 },
        { postId: "p2", userId: "b", type: "repost", latencySec: 120 },
        { postId: "p1", userId: "c", type: "like", latencySec: 3000 },
      ],
      members,
      DEFAULT_SETTINGS,
    );
    const b = scores.find((s) => s.userId === "b")!;
    const c = scores.find((s) => s.userId === "c")!;
    expect(b.participation).toBe(1);
    expect(c.participation).toBe(0.5);
    expect(b.score).toBeGreaterThan(c.score);
    expect(b.medianResponseSec).toBe(90);
    expect(scores.find((s) => s.userId === "a")!.boostReceivedRate).toBe(0.75);
  });

  it("ignores removed likes and posts from before joining", () => {
    const late = [{ userId: "a", joinedAt: new Date("2026-10-01") }, { userId: "b", joinedAt: new Date("2026-11-02") }];
    const s = computeScores([{ id: "p1", authorUserId: "a", postedAt: t0 }], [{ postId: "p1", userId: "b", type: "like", latencySec: 1, gone: true }], late, DEFAULT_SETTINGS);
    expect(s.find((x) => x.userId === "b")!.eligiblePosts).toBe(0);
  });

  it("estimates monthly requests", () => {
    const e = estimateMonthlyRequests({ members: 10, pollIntervalSec: 10, postsPerMemberPerDay: 2 });
    expect(e.search).toBe(259200);
    expect(e.checksPerPost).toBeGreaterThan(50);
  });
});

describe("search queries", () => {
  it("chunks handles under the query length limit", () => {
    const handles = Array.from({ length: 60 }, (_, i) => `member_handle_${i}`);
    const qs = buildFromQueries(handles, false);
    expect(qs.length).toBeGreaterThan(1);
    for (const q of qs) expect(q.length).toBeLessThanOrEqual(512);
    expect(qs.join(" ")).toContain("from:member_handle_59");
  });
});
