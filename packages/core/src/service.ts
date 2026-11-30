import { createHash } from "node:crypto";
import { and, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { encrypt, inviteCode, randomToken, sha256 } from "./crypto";
import type { Db } from "./db/client";
import {
  apiCalls,
  DEFAULT_SETTINGS,
  devices,
  engagements,
  groups,
  memberships,
  notifications,
  oauthStates,
  posts,
  sessions,
  users,
  type GroupSettings,
} from "./db/schema";
import { defaultAssumptions, estimateMonthlyCost, spendFromUsage, X_PRICES } from "./pricing";
import { computeScores } from "./scoring";
import { mockGroupsAllowed, mockUserId, xForGroup } from "./x";
import { sendPush } from "./push";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Group = typeof groups.$inferSelect;

// ---------- Groups ----------

export const createGroupInput = z.object({
  name: z.string().trim().min(1).max(60),
  xClientId: z.string().trim().min(1),
  xClientSecret: z.string().trim().optional(),
  xBearerToken: z.string().trim().min(1),
  pollIntervalSec: z.number().int().min(5).max(3600).optional(),
});

/** Creates a group and returns a one-time setup token; whoever signs in with it becomes admin. */
export async function createGroup(db: Db, input: z.infer<typeof createGroupInput>) {
  if (input.xClientId === "mock" && !mockGroupsAllowed()) throw new HttpError(400, "Demo groups are turned off on this server");
  const setupToken = randomToken();
  const [group] = await db
    .insert(groups)
    .values({
      name: input.name,
      inviteCode: inviteCode(),
      xClientId: input.xClientId,
      xClientSecretEnc: input.xClientSecret ? encrypt(input.xClientSecret) : null,
      xBearerEnc: encrypt(input.xBearerToken),
      pollIntervalSec: input.pollIntervalSec ?? 10,
      setupTokenHash: sha256(setupToken),
    })
    .returning();
  return { group: publicGroup(group, 0), setupToken };
}

const DEMO_MEMBERS = [
  ["mayachen", "Maya Chen"],
  ["devinships", "Devin Okafor"],
  ["priyakapoor", "Priya Kapoor"],
  ["tomasreyes", "Tomás Reyes"],
  ["lenahoff", "Lena Hoffmann"],
] as const;

/**
 * A demo group on the fake X: five simulated members who post and boost on their
 * own. You sign in as any handle on the demo sign-in page. Used to try the app
 * without an X developer account, and for App Review.
 */
const DEMO_YOU = [
  ["alexmorgan", "Alex Morgan"],
  ["jordanlee", "Jordan Lee"],
  ["samrivera", "Sam Rivera"],
  ["caseykim", "Casey Kim"],
  ["rileyparker", "Riley Parker"],
] as const;

/**
 * One tap: a demo group plus a demo account for you (a handle is picked for you),
 * signed in straight away. Returns a session token, no X sign-in involved.
 */
export async function startDemo(db: Db) {
  const { group } = await createDemoGroup(db);
  const [base, name] = DEMO_YOU[Math.floor(Math.random() * DEMO_YOU.length)];
  const handle = `${base}${Math.floor(10 + Math.random() * 90)}`;
  const [user] = await db
    .insert(users)
    .values({ xUserId: mockUserId(`${handle}_${randomToken(6)}`), handle, name })
    .returning();
  await db.insert(memberships).values({ groupId: group.id, userId: user.id, role: "admin", accessTokenEnc: encrypt(`mock:${handle}`) });
  await db.update(groups).set({ setupTokenHash: null }).where(eq(groups.id, group.id));
  const sessionToken = randomToken();
  await db.insert(sessions).values({ tokenHash: sha256(sessionToken), userId: user.id });
  return { sessionToken, groupId: group.id, handle, name };
}

export async function createDemoGroup(db: Db) {
  if (!mockGroupsAllowed()) throw new HttpError(400, "Demo groups are turned off on this server");
  const created = await createGroup(db, { name: "Demo Boost", xClientId: "mock", xBearerToken: "mock", pollIntervalSec: 5 });
  await db
    .update(groups)
    .set({ settings: { ...DEFAULT_SETTINGS, demoMembers: DEMO_MEMBERS.map(([h]) => h) } })
    .where(eq(groups.id, created.group.id));
  for (const [handle, name] of DEMO_MEMBERS) {
    const [user] = await db
      .insert(users)
      .values({ xUserId: mockUserId(handle), handle, name })
      .onConflictDoUpdate({ target: users.xUserId, set: { handle, name } })
      .returning();
    await db.insert(memberships).values({
      groupId: created.group.id,
      userId: user.id,
      role: "member",
      joinedAt: new Date(Date.now() - 86400_000),
      accessTokenEnc: encrypt(`mock:${handle}`),
    });
  }
  return { ...created, group: { ...created.group, memberCount: DEMO_MEMBERS.length } };
}

export function publicGroup(g: Group, memberCount: number) {
  return { id: g.id, name: g.name, inviteCode: g.inviteCode, memberCount, pollIntervalSec: g.pollIntervalSec, demo: !!g.settings.demoMembers?.length };
}

/**
 * Demo groups only: there is no real post to open on X, so Boost records your
 * like and repost directly, timed from when the post went up.
 */
export async function demoBoost(db: Db, groupId: string, postId: string, userId: string) {
  const { group } = await requireMembership(db, groupId, userId);
  if (!group.settings.demoMembers?.length) throw new HttpError(400, "Only demo groups can boost from the app");
  const [p] = await db.select().from(posts).where(and(eq(posts.id, postId), eq(posts.groupId, groupId)));
  if (!p) throw new HttpError(404, "Post not found");
  if (p.authorUserId === userId) throw new HttpError(400, "That's your own post");
  const now = new Date();
  const latencySec = Math.max(0, Math.round((now.getTime() - p.postedAt.getTime()) / 1000));
  for (const type of ["like", "repost"] as const) {
    await db
      .insert(engagements)
      .values({ groupId, postId, userId, type, occurredAt: now, firstSeenAt: now, latencySec })
      .onConflictDoNothing();
  }
  return { latencySec };
}

export async function findGroupByInvite(db: Db, code: string) {
  const [g] = await db.select().from(groups).where(eq(groups.inviteCode, code.trim().toUpperCase()));
  if (!g) throw new HttpError(404, "No group with that code");
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(memberships)
    .where(and(eq(memberships.groupId, g.id), isNull(memberships.removedAt)));
  return { group: g, public: publicGroup(g, count) };
}

// ---------- Sign in with X (OAuth 2.0 + PKCE, through the group's own X app) ----------

export function callbackUrl(origin: string) {
  return `${process.env.PUBLIC_API_URL ?? origin}/api/auth/x/callback`;
}

export async function startSignIn(db: Db, opts: { origin: string; inviteCode?: string; setupToken?: string; groupId?: string; returnTo: string }) {
  let group: Group | undefined;
  if (opts.setupToken) {
    [group] = await db.select().from(groups).where(eq(groups.setupTokenHash, sha256(opts.setupToken)));
  } else if (opts.inviteCode) {
    group = (await findGroupByInvite(db, opts.inviteCode)).group;
  }
  if (!group) throw new HttpError(404, "Group not found");
  const state = randomToken(24);
  const codeVerifier = randomToken(48);
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  await db.insert(oauthStates).values({ state, groupId: group.id, codeVerifier, returnTo: opts.returnTo, setupToken: opts.setupToken });
  return xForGroup(db, group).authorizeUrl({ redirectUri: callbackUrl(opts.origin), state, codeChallenge });
}

export async function completeSignIn(db: Db, opts: { origin: string; state: string; code: string }) {
  const [st] = await db.delete(oauthStates).where(eq(oauthStates.state, opts.state)).returning();
  if (!st || Date.now() - st.createdAt.getTime() > 15 * 60_000) throw new HttpError(400, "Sign-in expired, try again");
  const [group] = await db.select().from(groups).where(eq(groups.id, st.groupId));
  const x = xForGroup(db, group);
  const tokens = await x.exchangeCode({ code: opts.code, redirectUri: callbackUrl(opts.origin), codeVerifier: st.codeVerifier });
  const me = await x.me(tokens.accessToken);

  const [user] = await db
    .insert(users)
    .values({ xUserId: me.id, handle: me.handle, name: me.name, avatarUrl: me.avatarUrl })
    .onConflictDoUpdate({ target: users.xUserId, set: { handle: me.handle, name: me.name, avatarUrl: me.avatarUrl, updatedAt: new Date() } })
    .returning();

  const isSetup = st.setupToken != null && group.setupTokenHash === sha256(st.setupToken);
  const tokenFields = {
    accessTokenEnc: encrypt(tokens.accessToken),
    refreshTokenEnc: tokens.refreshToken ? encrypt(tokens.refreshToken) : null,
    tokenExpiresAt: tokens.expiresAt,
    scopes: tokens.scope,
    removedAt: null,
  };
  const [existing] = await db.select().from(memberships).where(and(eq(memberships.groupId, group.id), eq(memberships.userId, user.id)));
  if (existing?.removedAt && !isSetup) throw new HttpError(403, "You were removed from this group");
  if (existing) {
    await db.update(memberships).set({ ...tokenFields, ...(isSetup ? { role: "admin" as const } : {}) }).where(eq(memberships.id, existing.id));
  } else {
    await db.insert(memberships).values({ groupId: group.id, userId: user.id, role: isSetup ? "admin" : "member", ...tokenFields });
  }
  if (isSetup) await db.update(groups).set({ setupTokenHash: null }).where(eq(groups.id, group.id));
  if (group.pausedReason === "Everyone left the group") await db.update(groups).set({ pausedReason: null }).where(eq(groups.id, group.id));
  // A group always has an admin: whoever joins an admin-less group takes it on.
  const [anyAdmin] = await db
    .select({ id: memberships.id })
    .from(memberships)
    .where(and(eq(memberships.groupId, group.id), eq(memberships.role, "admin"), isNull(memberships.removedAt)));
  if (!anyAdmin) {
    await db.update(memberships).set({ role: "admin" }).where(and(eq(memberships.groupId, group.id), eq(memberships.userId, user.id)));
  }

  const sessionToken = randomToken();
  await db.insert(sessions).values({ tokenHash: sha256(sessionToken), userId: user.id });
  return { sessionToken, groupId: group.id, returnTo: st.returnTo };
}

export async function userForSession(db: Db, token: string | null | undefined) {
  if (!token) throw new HttpError(401, "Sign in required");
  const [row] = await db
    .select({ user: users, sessionId: sessions.id })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.tokenHash, sha256(token)));
  if (!row) throw new HttpError(401, "Session expired");
  void db.update(sessions).set({ lastUsedAt: new Date() }).where(eq(sessions.id, row.sessionId)).catch(() => {});
  return row.user;
}

export async function signOut(db: Db, token: string) {
  await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
}

async function requireMembership(db: Db, groupId: string, userId: string, role?: "admin") {
  const [m] = await db
    .select()
    .from(memberships)
    .where(and(eq(memberships.groupId, groupId), eq(memberships.userId, userId), isNull(memberships.removedAt)));
  if (!m) throw new HttpError(404, "Group not found");
  if (role === "admin" && m.role !== "admin") throw new HttpError(403, "Admins only");
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
  return { membership: m, group };
}

// ---------- Reads for the app ----------

export async function myGroups(db: Db, userId: string) {
  const rows = await db
    .select({ group: groups, role: memberships.role })
    .from(memberships)
    .innerJoin(groups, eq(groups.id, memberships.groupId))
    .where(and(eq(memberships.userId, userId), isNull(memberships.removedAt)));
  const counts = rows.length
    ? await db
        .select({ groupId: memberships.groupId, count: sql<number>`count(*)::int` })
        .from(memberships)
        .where(and(inArray(memberships.groupId, rows.map((r) => r.group.id)), isNull(memberships.removedAt)))
        .groupBy(memberships.groupId)
    : [];
  const countOf = new Map(counts.map((c) => [c.groupId, c.count]));
  return rows.map((r) => ({ ...publicGroup(r.group, countOf.get(r.group.id) ?? 0), role: r.role }));
}

async function groupMembers(db: Db, groupId: string) {
  return db
    .select({ userId: users.id, handle: users.handle, name: users.name, avatarUrl: users.avatarUrl, role: memberships.role, joinedAt: memberships.joinedAt })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(and(eq(memberships.groupId, groupId), isNull(memberships.removedAt)));
}

export async function feed(db: Db, groupId: string, userId: string, limit = 50) {
  await requireMembership(db, groupId, userId);
  const members = await groupMembers(db, groupId);
  const byId = new Map(members.map((m) => [m.userId, m]));
  const rows = await db.select().from(posts).where(eq(posts.groupId, groupId)).orderBy(desc(posts.postedAt)).limit(limit);
  const ids = rows.map((p) => p.id);
  const engs = ids.length
    ? await db.select().from(engagements).where(and(inArray(engagements.postId, ids), isNull(engagements.goneAt)))
    : [];
  return rows.map((p) => {
    const author = byId.get(p.authorUserId);
    const pe = engs.filter((e) => e.postId === p.id);
    const eligible = members.filter((m) => m.userId !== p.authorUserId && m.joinedAt <= p.postedAt).length;
    return {
      id: p.id,
      xPostId: p.xPostId,
      url: `https://x.com/${author?.handle ?? "i"}/status/${p.xPostId}`,
      author: author ? { userId: author.userId, handle: author.handle, name: author.name, avatarUrl: author.avatarUrl } : null,
      text: p.text,
      postedAt: p.postedAt.toISOString(),
      mine: p.authorUserId === userId,
      myEngagement: [...new Set(pe.filter((e) => e.userId === userId).map((e) => e.type))],
      boosters: new Set(pe.map((e) => e.userId)).size,
      eligible,
    };
  });
}

export async function postDetail(db: Db, groupId: string, postId: string, userId: string) {
  await requireMembership(db, groupId, userId);
  const [p] = await db.select().from(posts).where(and(eq(posts.id, postId), eq(posts.groupId, groupId)));
  if (!p) throw new HttpError(404, "Post not found");
  const members = await groupMembers(db, groupId);
  const engs = await db.select().from(engagements).where(eq(engagements.postId, p.id));
  const author = members.find((m) => m.userId === p.authorUserId);
  const rows = members
    .filter((m) => m.userId !== p.authorUserId)
    .map((m) => {
      const mine = engs.filter((e) => e.userId === m.userId);
      const live = mine.filter((e) => !e.goneAt);
      return {
        userId: m.userId,
        handle: m.handle,
        name: m.name,
        avatarUrl: m.avatarUrl,
        firstResponseSec: live.length ? Math.min(...live.map((e) => e.latencySec)) : null,
        engagements: mine.map((e) => ({
          type: e.type,
          latencySec: e.latencySec,
          exact: e.occurredAt != null,
          firstSeenAt: e.firstSeenAt.toISOString(),
          observedAfter: e.observedAfter?.toISOString() ?? null,
          gone: e.goneAt != null,
        })),
      };
    })
    .sort((a, b) => (a.firstResponseSec ?? Infinity) - (b.firstResponseSec ?? Infinity));
  return {
    id: p.id,
    xPostId: p.xPostId,
    url: `https://x.com/${author?.handle ?? "i"}/status/${p.xPostId}`,
    author: author ? { userId: author.userId, handle: author.handle, name: author.name } : null,
    text: p.text,
    postedAt: p.postedAt.toISOString(),
    lastCheckedAt: p.lastCheckedAt?.toISOString() ?? null,
    tracking: p.nextCheckAt != null,
    members: rows,
  };
}

export async function leaderboard(db: Db, groupId: string, userId: string, days = 30) {
  const { group } = await requireMembership(db, groupId, userId);
  const since = new Date(Date.now() - days * 86400_000);
  const members = await groupMembers(db, groupId);
  const ps = await db.select().from(posts).where(and(eq(posts.groupId, groupId), gte(posts.postedAt, since)));
  const engs = ps.length
    ? await db.select().from(engagements).where(inArray(engagements.postId, ps.map((p) => p.id)))
    : [];
  const scores = computeScores(
    ps.map((p) => ({ id: p.id, authorUserId: p.authorUserId, postedAt: p.postedAt })),
    engs.map((e) => ({ postId: e.postId, userId: e.userId, type: e.type, latencySec: e.latencySec, gone: e.goneAt != null })),
    members.map((m) => ({ userId: m.userId, joinedAt: m.joinedAt })),
    group.settings,
  );
  const byId = new Map(members.map((m) => [m.userId, m]));
  return {
    days,
    posts: ps.length,
    rows: scores.map((s, i) => ({ rank: i + 1, handle: byId.get(s.userId)?.handle, name: byId.get(s.userId)?.name, avatarUrl: byId.get(s.userId)?.avatarUrl, ...s })),
  };
}

// ---------- Admin ----------

export const settingsInput = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  xClientId: z.string().trim().min(1).optional(),
  xClientSecret: z.string().trim().min(1).optional(),
  xBearerToken: z.string().trim().min(1).optional(),
  pollIntervalSec: z.number().int().min(5).max(3600).optional(),
  paused: z.boolean().optional(),
  settings: z
    .object({
      weights: z.object({ like: z.number(), repost: z.number(), reply: z.number(), quote: z.number() }).partial().optional(),
      speedWindowSec: z.number().int().min(0).optional(),
      includeReplies: z.boolean().optional(),
      rawRetentionDays: z.number().int().min(0).max(365).optional(),
    })
    .optional(),
});

export async function groupSettings(db: Db, groupId: string, userId: string) {
  const { group, membership } = await requireMembership(db, groupId, userId);
  const members = await groupMembers(db, groupId);
  const monthAgo = new Date(Date.now() - 30 * 86400_000);
  const usage = await db
    .select({ endpoint: apiCalls.endpoint, calls: sql<number>`count(*)::int`, results: sql<number>`coalesce(sum(${apiCalls.resultCount}),0)::int` })
    .from(apiCalls)
    .where(and(eq(apiCalls.groupId, groupId), gte(apiCalls.at, monthAgo)))
    .groupBy(apiCalls.endpoint);
  const isAdmin = membership.role === "admin";
  const [{ recentPosts }] = await db
    .select({ recentPosts: sql<number>`count(*)::int` })
    .from(posts)
    .where(and(eq(posts.groupId, groupId), gte(posts.postedAt, monthAgo)));
  const assumptions = defaultAssumptions(members.length);
  // Use the group's real posting rate once it has a few days of history; before that, the default.
  const ageDays = Math.min(30, (Date.now() - group.createdAt.getTime()) / 86400_000);
  if (ageDays >= 3 && recentPosts >= 5 && members.length) {
    assumptions.postsPerMemberPerDay = Math.max(0.1, Math.round((recentPosts / ageDays / members.length) * 10) / 10);
  }
  return {
    ...publicGroup(group, members.length),
    role: membership.role,
    paused: group.pausedReason != null,
    settings: group.settings,
    x: isAdmin ? { clientId: group.xClientId, hasClientSecret: group.xClientSecretEnc != null, hasBearerToken: true } : null,
    demo: !!group.settings.demoMembers?.length,
    cost: {
      estimate: estimateMonthlyCost(assumptions, group.pollIntervalSec),
      spentLast30Days: isAdmin ? spendFromUsage(usage) : null,
      prices: X_PRICES,
    },
    usageLast30Days: isAdmin ? usage : null,
    members: members.map((m) => ({ userId: m.userId, handle: m.handle, name: m.name, role: m.role, joinedAt: m.joinedAt.toISOString() })),
  };
}

export async function updateGroupSettings(db: Db, groupId: string, userId: string, input: z.infer<typeof settingsInput>) {
  const { group } = await requireMembership(db, groupId, userId, "admin");
  const merged: GroupSettings = {
    ...DEFAULT_SETTINGS,
    ...group.settings,
    ...input.settings,
    weights: { ...DEFAULT_SETTINGS.weights, ...group.settings.weights, ...input.settings?.weights },
  };
  await db
    .update(groups)
    .set({
      name: input.name,
      xClientId: input.xClientId,
      xClientSecretEnc: input.xClientSecret ? encrypt(input.xClientSecret) : undefined,
      xBearerEnc: input.xBearerToken ? encrypt(input.xBearerToken) : undefined,
      pollIntervalSec: input.pollIntervalSec,
      pausedReason: input.paused === undefined ? undefined : input.paused ? "Paused by admin" : null,
      settings: merged,
    })
    .where(eq(groups.id, groupId));
  return groupSettings(db, groupId, userId);
}

export async function rotateInvite(db: Db, groupId: string, userId: string) {
  await requireMembership(db, groupId, userId, "admin");
  const [g] = await db.update(groups).set({ inviteCode: inviteCode() }).where(eq(groups.id, groupId)).returning();
  return { inviteCode: g.inviteCode };
}

/**
 * Removes a member (admin), or lets a member leave (target = self). If the last
 * admin leaves, the longest-standing member becomes admin. If no real people
 * are left, the group stops checking X so it stops costing anything.
 */
export async function removeMember(db: Db, groupId: string, userId: string, targetUserId: string) {
  const { group } = await requireMembership(db, groupId, userId, targetUserId === userId ? undefined : "admin");
  const where = and(eq(memberships.groupId, groupId), eq(memberships.userId, targetUserId));
  if (targetUserId === userId) {
    // Leaving on your own: drop the membership so you can rejoin later. Your posts and boosts stay in the history.
    await db.delete(memberships).where(where);
  } else {
    // Removed by an admin: keep the row so the same invite can't be used to rejoin.
    await db.update(memberships).set({ removedAt: new Date(), accessTokenEnc: null, refreshTokenEnc: null }).where(where);
  }

  const remaining = await db
    .select({ membershipId: memberships.id, role: memberships.role, handle: users.handle })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(and(eq(memberships.groupId, groupId), isNull(memberships.removedAt)))
    .orderBy(memberships.joinedAt);
  const simulated = new Set(group.settings.demoMembers ?? []);
  const people = remaining.filter((m) => !simulated.has(m.handle));

  if (!people.length) {
    await db.update(groups).set({ pausedReason: "Everyone left the group" }).where(eq(groups.id, groupId));
    return { promoted: null, paused: true };
  }
  if (!people.some((m) => m.role === "admin")) {
    await db.update(memberships).set({ role: "admin" }).where(eq(memberships.id, people[0].membershipId));
    return { promoted: people[0].handle, paused: false };
  }
  return { promoted: null, paused: false };
}

export async function registerDevice(db: Db, userId: string, pushToken: string, platform?: string) {
  await db
    .insert(devices)
    .values({ userId, pushToken, platform })
    .onConflictDoUpdate({ target: devices.pushToken, set: { userId, platform, disabledAt: null } });
}

/** Raw export of everything recorded for a group (posts, engagements, notifications). Admin only. */
export async function exportGroup(db: Db, groupId: string, userId: string) {
  await requireMembership(db, groupId, userId, "admin");
  const [ps, es, ns, ms] = await Promise.all([
    db.select().from(posts).where(eq(posts.groupId, groupId)),
    db.select().from(engagements).where(eq(engagements.groupId, groupId)),
    db.select().from(notifications).where(eq(notifications.groupId, groupId)),
    groupMembers(db, groupId),
  ]);
  return { members: ms, posts: ps, engagements: es, notifications: ns };
}

/** Sends a test push to every device this user has turned notifications on for. */
export async function sendTestPush(db: Db, userId: string) {
  const targets = await db
    .select({ pushToken: devices.pushToken, platform: devices.platform })
    .from(devices)
    .where(and(eq(devices.userId, userId), isNull(devices.disabledAt)));
  if (!targets.length) return { devices: 0, sent: 0, failed: 0, detail: "No devices have notifications turned on yet" };
  const results = await sendPush(
    targets.map((t) => ({
      to: t.pushToken,
      platform: t.platform,
      title: "Notifications are working",
      body: "You'll get one like this the moment someone in your group posts.",
      data: { kind: "test" },
    })),
  );
  const gone = results.filter((r) => r.deviceGone).map((r) => r.to);
  if (gone.length) await db.update(devices).set({ disabledAt: new Date() }).where(inArray(devices.pushToken, gone));
  const failed = results.filter((r) => !r.ok);
  return { devices: targets.length, sent: results.length - failed.length, failed: failed.length, detail: failed[0]?.detail ?? null };
}
