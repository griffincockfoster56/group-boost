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

describe("demo groups and boost reports", () => {
  it("seeds simulated members, and tells authors who showed up", async () => {
    process.env.MOCK_POST_EVERY_SEC = "0.001";
    process.env.PUSH_MODE = "log";
    const { createDemoGroup, registerDevice } = await import("../src/service");
    const { schema } = await import("../src/db/client");
    const db = await createMemoryDb();
    const { group, setupToken } = await createDemoGroup(db);
    const me = await signIn(db, "tester", { setupToken });
    const settings = await groupSettings(db, group.id, (await userForSession(db, me.sessionToken)).id);
    expect(settings.members).toHaveLength(6);
    for (const u of await db.select().from(schema.users)) await registerDevice(db, u.id, `ExponentPushToken[${u.handle}]`, "ios");

    for (let i = 0; i < 50; i++) {
      vi.setSystemTime(new Date(Date.now() + 30_000));
      await runTick(db, new Date());
    }
    const posts = await db.select().from(schema.posts);
    expect(posts.length).toBeGreaterThan(3);
    expect(posts.some((p) => p.summaryNotifiedAt)).toBe(true);
    const sent = await db.select().from(schema.notifications);
    expect(sent.length).toBeGreaterThan(posts.length);
  });
});

describe("demo boost", () => {
  it("records your boost, keeps it, and the simulator never acts for you", async () => {
    process.env.MOCK_POST_EVERY_SEC = "0.001";
    process.env.PUSH_MODE = "log";
    const { createDemoGroup, demoBoost, feed } = await import("../src/service");
    const db = await createMemoryDb();
    const { group, setupToken } = await createDemoGroup(db);
    const me = await userForSession(db, (await signIn(db, "nightowl", { setupToken })).sessionToken);
    for (let i = 0; i < 6; i++) {
      vi.setSystemTime(new Date(Date.now() + 30_000));
      await runTick(db, new Date());
    }
    let posts = await feed(db, group.id, me.id);
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every((p) => !p.mine && p.myEngagement.length === 0)).toBe(true);
    await demoBoost(db, group.id, posts[0].id, me.id);
    for (let i = 0; i < 6; i++) {
      vi.setSystemTime(new Date(Date.now() + 30_000));
      await runTick(db, new Date());
    }
    posts = await feed(db, group.id, me.id);
    const boosted = posts.find((p) => p.myEngagement.length > 0);
    expect(boosted?.myEngagement.sort()).toEqual(["like", "repost"]);
    expect(posts.filter((p) => p.myEngagement.length > 0)).toHaveLength(1);
  });
});

describe("leaving a group", () => {
  it("hands admin to the next member, and pauses an empty group", async () => {
    const { removeMember } = await import("../src/service");
    const { schema } = await import("../src/db/client");
    const { eq } = await import("drizzle-orm");
    const db = await createMemoryDb();
    const { group, setupToken } = await createGroup(db, { name: "Leavers", xClientId: "mock", xBearerToken: "mock" });
    const admin = await userForSession(db, (await signIn(db, "firstadmin", { setupToken })).sessionToken);
    const member = await userForSession(db, (await signIn(db, "secondmember", { inviteCode: group.inviteCode })).sessionToken);

    expect(await removeMember(db, group.id, admin.id, admin.id)).toEqual({ promoted: "secondmember", paused: false });
    expect((await groupSettings(db, group.id, member.id)).role).toBe("admin");

    expect(await removeMember(db, group.id, member.id, member.id)).toEqual({ promoted: null, paused: true });
    const [g] = await db.select().from(schema.groups).where(eq(schema.groups.id, group.id));
    expect(g.pausedReason).toBe("Everyone left the group");
  });
});

describe("rejoining", () => {
  it("lets someone who left come back, and unpauses the group", async () => {
    const { removeMember } = await import("../src/service");
    const db = await createMemoryDb();
    const { group, setupToken } = await createGroup(db, { name: "Comeback", xClientId: "mock", xBearerToken: "mock" });
    const me = await userForSession(db, (await signIn(db, "boomerang", { setupToken })).sessionToken);
    await removeMember(db, group.id, me.id, me.id);
    const back = await userForSession(db, (await signIn(db, "boomerang", { inviteCode: group.inviteCode })).sessionToken);
    const s = await groupSettings(db, group.id, back.id);
    expect(s.paused).toBe(false);
    expect(s.members).toHaveLength(1);
    expect(s.role).toBe("admin");
  });
});
