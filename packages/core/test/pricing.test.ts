import { describe, expect, it } from "vitest";
import { defaultAssumptions, estimateMonthlyCost, spendFromUsage } from "../src/pricing";

describe("cost estimate", () => {
  it("prices a small group from posts and engagers, not polling", () => {
    const e = estimateMonthlyCost({ members: 10, postsPerMemberPerDay: 2, likersPerPost: 20, repostersPerPost: 5, memberRepliesPerPost: 3 }, 5);
    expect(e.postsPerMonth).toBe(600);
    // per post: 0.005 + 20*0.01 + 5*0.01 + 3*0.005 = 0.27
    expect(e.perPostUsd).toBe(0.27);
    expect(e.monthlyUsd).toBe(162);
    expect(e.overSearchLimit).toBe(false);
  });

  it("flags polling that would exceed X's search rate limit", () => {
    expect(estimateMonthlyCost(defaultAssumptions(60), 5).overSearchLimit).toBe(true);
    expect(estimateMonthlyCost(defaultAssumptions(60), 10).overSearchLimit).toBe(false);
  });

  it("turns the usage log into spend, ignoring the simulated X", () => {
    const s = spendFromUsage([
      { endpoint: "/tweets/search/recent", results: 100 },
      { endpoint: "/tweets/:id/liking_users", results: 50 },
      { endpoint: "mock:search/recent", results: 999 },
    ]);
    expect(s).toEqual({ usd: 1, postsRead: 100, usersRead: 50 });
  });
});
