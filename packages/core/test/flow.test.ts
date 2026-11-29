import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createMemoryDb, type Db } from "../src/db/client";
import { runTick } from "../src/poller";
import { completeSignIn, createGroup, feed, findGroupByInvite, groupSettings, leaderboard, postDetail, startSignIn, userForSession } from "../src/service";

const ORIGIN = "http://localhost:3000";

async function signIn(db: Db, handle: string, opts: { inviteCode?: string; setupToken?: string }) {
  const url = new URL(await startSignIn(db, { origin: ORIGIN, returnTo: "groupboost://auth", ...opts }));
  expect(url.pathname).toBe("/api/auth/x/mock");
  return completeSignIn(db, { origin: ORIGIN, state: url.searchParams.get("state")!, code: `mock:${handle}` });
}

describe("end to end with mock X", () => {
  let db: Db;
  beforeAll(async () => {
    process.env.MOCK_POST_EVERY_SEC = "0.001";
    process.env.PUSH_MODE = "log";
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-28T12:00:00Z"));
    db = await createMemoryDb();
  });
  afterAll(() => vi.useRealTimers());

  it("creates a group, signs members in, detects posts and engagement", async () => {
    const { group, setupToken } = await createGroup(db, { name: "Founders", xClientId: "mock", xBearerToken: "mock" });
    const admin = await signIn(db, "griffin", { setupToken });
    const code = (await findGroupByInvite(db, group.inviteCode)).public.inviteCode;
    for (const h of ["ana", "ben", "cy", "dee", "eli"]) await signIn(db, h, { inviteCode: code });

    const me = await userForSession(db, admin.sessionToken);
    const settings = await groupSettings(db, group.id, me.id);
    expect(settings.role).toBe("admin");
    expect(settings.members).toHaveLength(6);

    const first = await runTick(db);
    expect(first.newPosts).toBe(1);

    // Advance through the engagement schedule.
    for (let i = 0; i < 40; i++) {
      vi.setSystemTime(new Date(Date.now() + 30_000));
      await runTick(db, new Date());
    }
    await new Promise((r) => setTimeout(r, 50));

    const posts = await feed(db, group.id, me.id);
    expect(posts.length).toBeGreaterThan(1);
    const detail = await postDetail(db, group.id, posts.at(-1)!.id, me.id);
    expect(detail.members.some((m) => m.engagements.length > 0)).toBe(true);

    const board = await leaderboard(db, group.id, me.id);
    expect(board.rows).toHaveLength(6);
    expect(board.rows[0].score).toBeGreaterThan(0);
  });
});
