import { and, asc, eq, inArray, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import { decrypt, encrypt } from "./crypto";
import type { Db } from "./db/client";
import { apiCalls, devices, engagements, groups, memberships, notifications, posts, users, type EngagementType } from "./db/schema";
import { sendPush } from "./push";
import { nextCheckDelaySec } from "./scoring";
import { xForGroup, type XApi } from "./x";

type Group = typeof groups.$inferSelect;
type Member = { userId: string; xUserId: string; handle: string; membershipId: string; joinedAt: Date };

const LEASE_SEC = 30;
/** On a group's first poll, only notify about posts this fresh. */
const FIRST_RUN_NOTIFY_WINDOW_MS = 10 * 60 * 1000;

export type TickReport = { groups: number; newPosts: number; checkedPosts: number; newEngagements: number; errors: string[] };

/**
 * One polling pass over every group that is due. Safe to run from several
 * processes at once: each group is claimed with a short lease row update.
 */
export async function runTick(db: Db, now = new Date()): Promise<TickReport> {
  const report: TickReport = { groups: 0, newPosts: 0, checkedPosts: 0, newEngagements: 0, errors: [] };
  const claimed = await db
    .update(groups)
    .set({ leaseUntil: new Date(now.getTime() + LEASE_SEC * 1000) })
    .where(
      and(
        isNull(groups.pausedReason),
        // Demo groups stop being polled after a day so abandoned demos don't run forever.
        sql`not (${groups.settings} ? 'demoMembers' and ${groups.createdAt} < ${now.toISOString()}::timestamptz - interval '1 day')`,
        or(isNull(groups.leaseUntil), lt(groups.leaseUntil, now)),
        or(isNull(groups.lastPolledAt), sql`${groups.lastPolledAt} <= ${now.toISOString()}::timestamptz - make_interval(secs => ${groups.pollIntervalSec} - 0.5)`),
      ),
    )
    .returning();

  await Promise.all(
    claimed.map(async (group) => {
      report.groups++;
      try {
        const r = await pollGroup(db, group, now);
        report.newPosts += r.newPosts;
        report.checkedPosts += r.checkedPosts;
        report.newEngagements += r.newEngagements;
      } catch (err) {
        report.errors.push(`${group.id}: ${String(err)}`);
        console.error(`poll failed for group ${group.id}`, err);
      } finally {
        await db.update(groups).set({ leaseUntil: null, lastPolledAt: now }).where(eq(groups.id, group.id));
      }
    }),
  );

  if (Math.random() < 0.01) await pruneRawResponses(db).catch(() => {});
  return report;
}

async function activeMembers(db: Db, groupId: string): Promise<Member[]> {
  return db
    .select({ userId: users.id, xUserId: users.xUserId, handle: users.handle, membershipId: memberships.id, joinedAt: memberships.joinedAt })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(and(eq(memberships.groupId, groupId), isNull(memberships.removedAt)));
}

export async function pollGroup(db: Db, group: Group, now = new Date()) {
  const x = xForGroup(db, group);
  const members = await activeMembers(db, group.id);
  const newPosts = await discoverPosts(db, x, group, members, now);
  const { checkedPosts, newEngagements } = await collectEngagement(db, x, group, members, now);
  return { newPosts, checkedPosts, newEngagements };
}

async function discoverPosts(db: Db, x: XApi, group: Group, members: Member[], now: Date): Promise<number> {
  if (!members.length) return 0;
  const byXId = new Map(members.map((m) => [m.xUserId, m]));
  const found = await x.searchFrom(
    members.map((m) => m.handle),
    { sinceId: group.searchSinceId ?? undefined, includeReplies: group.settings.includeReplies },
  );
  let newest = group.searchSinceId;
  let inserted = 0;
  for (const p of found) {
    if (!newest || BigInt(p.id) > BigInt(newest)) newest = p.id;
    const author = byXId.get(p.authorId);
    if (!author) continue;
    const [row] = await db
      .insert(posts)
      .values({
        groupId: group.id,
        xPostId: p.id,
        authorUserId: author.userId,
        text: p.text,
        isReply: p.isReply,
        postedAt: p.createdAt,
        discoveredAt: now,
        nextCheckAt: now,
        publicMetrics: p.publicMetrics,
      })
      .onConflictDoNothing()
      .returning();
    if (!row) continue;
    inserted++;
    const fresh = group.searchSinceId != null || now.getTime() - p.createdAt.getTime() < FIRST_RUN_NOTIFY_WINDOW_MS;
    if (fresh) await notifyNewPost(db, group, row, author, members);
  }
  if (newest !== group.searchSinceId) {
    await db.update(groups).set({ searchSinceId: newest }).where(eq(groups.id, group.id));
  }
  return inserted;
}

async function notifyNewPost(db: Db, group: Group, post: typeof posts.$inferSelect, author: Member, members: Member[]) {
  const recipients = members.filter((m) => m.userId !== author.userId).map((m) => m.userId);
  if (!recipients.length) return;
  const tokens = await devicesFor(db, recipients);
  const results = await sendPush(
    tokens.map((t) => ({
      to: t.pushToken,
      platform: t.platform,
      title: `@${author.handle} just posted`,
      body: post.text.length > 140 ? `${post.text.slice(0, 137)}...` : post.text,
      data: {
        groupId: group.id,
        postId: post.id,
        xPostId: post.xPostId,
        // Demo posts aren't on X, so a tap opens the post in the app instead.
        ...(group.settings.demoMembers?.length ? {} : { url: `https://x.com/${author.handle}/status/${post.xPostId}` }),
      },
    })),
  );
  await recordPushResults(db, group.id, post.id, tokens, results);
  await db.update(posts).set({ notifiedAt: new Date() }).where(eq(posts.id, post.id));
}

function devicesFor(db: Db, userIds: string[]) {
  return db
    .select({ userId: devices.userId, pushToken: devices.pushToken, platform: devices.platform })
    .from(devices)
    .where(and(inArray(devices.userId, userIds), isNull(devices.disabledAt)));
}

async function recordPushResults(
  db: Db,
  groupId: string,
  postId: string,
  tokens: { userId: string; pushToken: string }[],
  results: Awaited<ReturnType<typeof sendPush>>,
) {
  const tokenUser = new Map(tokens.map((t) => [t.pushToken, t.userId]));
  if (results.length) {
    await db.insert(notifications).values(
      results.map((r) => ({ groupId, postId, userId: tokenUser.get(r.to)!, status: r.ok ? "sent" : "failed", detail: r.detail })),
    );
  }
  const gone = results.filter((r) => r.deviceGone).map((r) => r.to);
  if (gone.length) await db.update(devices).set({ disabledAt: new Date() }).where(inArray(devices.pushToken, gone));
}

const SUMMARY_AFTER_MS = 15 * 60 * 1000;

/**
 * Tells the author who showed up: as soon as everyone has boosted, or 15 minutes
 * after posting, whichever comes first. Sent once per post.
 */
async function maybeSendSummary(db: Db, group: Group, post: typeof posts.$inferSelect, members: Member[], now: Date) {
  if (post.summaryNotifiedAt) return;
  const author = members.find((m) => m.userId === post.authorUserId);
  if (!author) return;
  const eligible = members.filter((m) => m.userId !== author.userId && m.joinedAt <= post.postedAt);
  if (!eligible.length) return;
  const engs = await db
    .select({ userId: engagements.userId, latencySec: engagements.latencySec })
    .from(engagements)
    .where(and(eq(engagements.postId, post.id), isNull(engagements.goneAt)));
  const first = new Map<string, number>();
  for (const e of engs) first.set(e.userId, Math.min(first.get(e.userId) ?? Infinity, e.latencySec));
  const everyone = eligible.every((m) => first.has(m.userId));
  if (!everyone && now.getTime() - post.postedAt.getTime() < SUMMARY_AFTER_MS) return;

  // Claim it first so two pollers never both send.
  const [claimed] = await db
    .update(posts)
    .set({ summaryNotifiedAt: now })
    .where(and(eq(posts.id, post.id), isNull(posts.summaryNotifiedAt)))
    .returning({ id: posts.id });
  if (!claimed) return;

  const byId = new Map(members.map((m) => [m.userId, m]));
  const fastest = [...first.entries()].sort((a, b) => a[1] - b[1])[0];
  const fmt = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`);
  const body =
    `${first.size} of ${eligible.length} boosted your post` +
    (fastest ? `. Fastest: @${byId.get(fastest[0])?.handle} in ${fmt(fastest[1])}.` : ".");
  const tokens = await devicesFor(db, [author.userId]);
  const results = await sendPush(
    tokens.map((t) => ({
      to: t.pushToken,
      platform: t.platform,
      title: everyone ? "Everyone showed up" : "Your boost report",
      body,
      data: { groupId: group.id, postId: post.id, kind: "summary" },
    })),
  );
  await recordPushResults(db, group.id, post.id, tokens, results);
}

/** Returns a valid access token for the member, refreshing through the group's X app if needed. */
async function memberAccessToken(db: Db, x: XApi, membershipId: string): Promise<string | null> {
  const [m] = await db.select().from(memberships).where(eq(memberships.id, membershipId));
  if (!m?.accessTokenEnc) return null;
  if (!m.tokenExpiresAt || m.tokenExpiresAt.getTime() > Date.now() + 60_000) return decrypt(m.accessTokenEnc);
  if (!m.refreshTokenEnc) return null;
  const t = await x.refresh(decrypt(m.refreshTokenEnc));
  await db
    .update(memberships)
    .set({
      accessTokenEnc: encrypt(t.accessToken),
      refreshTokenEnc: t.refreshToken ? encrypt(t.refreshToken) : m.refreshTokenEnc,
      tokenExpiresAt: t.expiresAt,
    })
    .where(eq(memberships.id, m.id));
  return t.accessToken;
}

async function collectEngagement(db: Db, x: XApi, group: Group, members: Member[], now: Date) {
  const due = await db
    .select()
    .from(posts)
    .where(and(eq(posts.groupId, group.id), isNotNull(posts.nextCheckAt), lte(posts.nextCheckAt, now)))
    .orderBy(asc(posts.nextCheckAt))
    .limit(25);
  const byXId = new Map(members.map((m) => [m.xUserId, m]));
  let newEngagements = 0;

  for (const post of due) {
    const author = members.find((m) => m.userId === post.authorUserId);
    const observedAfter = post.lastCheckedAt ?? post.postedAt;
    const seen: { userId: string; type: EngagementType; xRefId: string; occurredAt: Date | null }[] = [];
    const complete = new Set<EngagementType>();

    const settle = await Promise.allSettled([
      (async () => {
        if (!author) return;
        const token = await memberAccessToken(db, x, author.membershipId);
        if (!token) return;
        for (const id of await x.likingUsers(post.xPostId, token)) {
          const m = byXId.get(id);
          if (m) seen.push({ userId: m.userId, type: "like", xRefId: "", occurredAt: null });
        }
        complete.add("like");
      })(),
      (async () => {
        for (const id of await x.repostedBy(post.xPostId)) {
          const m = byXId.get(id);
          if (m) seen.push({ userId: m.userId, type: "repost", xRefId: "", occurredAt: null });
        }
        complete.add("repost");
      })(),
      (async () => {
        for (const q of await x.quotes(post.xPostId)) {
          const m = byXId.get(q.authorId);
          if (m) seen.push({ userId: m.userId, type: "quote", xRefId: q.id, occurredAt: q.createdAt });
        }
      })(),
      (async () => {
        const replies = await x.replies(post.xPostId, post.replySinceId ?? undefined, members.filter((m) => m.userId !== post.authorUserId).map((m) => m.handle));
        let newest = post.replySinceId;
        for (const r of replies) {
          if (!newest || BigInt(r.id) > BigInt(newest)) newest = r.id;
          const m = byXId.get(r.authorId);
          if (m) seen.push({ userId: m.userId, type: "reply", xRefId: r.id, occurredAt: r.createdAt });
        }
        if (newest !== post.replySinceId) await db.update(posts).set({ replySinceId: newest }).where(eq(posts.id, post.id));
      })(),
    ]);
    for (const s of settle) if (s.status === "rejected") console.warn(`engagement check failed for post ${post.xPostId}`, s.reason);

    const postedMs = post.postedAt.getTime();
    for (const e of seen) {
      if (e.userId === post.authorUserId) continue;
      // Likes/reposts carry no timestamp: estimate as the midpoint of the window they appeared in.
      const estimate = e.occurredAt ?? new Date((observedAfter.getTime() + now.getTime()) / 2);
      const [row] = await db
        .insert(engagements)
        .values({
          groupId: group.id,
          postId: post.id,
          userId: e.userId,
          type: e.type,
          xRefId: e.xRefId,
          occurredAt: e.occurredAt,
          observedAfter: e.occurredAt ? null : observedAfter,
          firstSeenAt: now,
          latencySec: Math.max(0, Math.round((estimate.getTime() - postedMs) / 1000)),
        })
        .onConflictDoUpdate({
          target: [engagements.postId, engagements.userId, engagements.type, engagements.xRefId],
          set: { goneAt: null },
          setWhere: isNotNull(engagements.goneAt),
        })
        .returning({ inserted: sql<boolean>`xmax = 0` });
      if (row?.inserted) newEngagements++;
    }

    // Un-likes and un-reposts: mark rows that disappeared, only when that list was fetched successfully.
    for (const type of complete) {
      const present = seen.filter((e) => e.type === type).map((e) => e.userId);
      await db
        .update(engagements)
        .set({ goneAt: now })
        .where(
          and(
            eq(engagements.postId, post.id),
            eq(engagements.type, type),
            isNull(engagements.goneAt),
            // Rows with an exact time came from somewhere other than this list (demo boosts); leave them.
            isNull(engagements.occurredAt),
            present.length ? sql`${engagements.userId} not in (${sql.join(present.map((p) => sql`${p}`), sql`, `)})` : sql`true`,
          ),
        );
    }

    await maybeSendSummary(db, group, post, members, now).catch((err) => console.warn("summary push failed", err));

    const ageSec = (now.getTime() - postedMs) / 1000;
    const delay = nextCheckDelaySec(ageSec, group.pollIntervalSec);
    await db
      .update(posts)
      .set({
        lastCheckedAt: now,
        checkCount: post.checkCount + 1,
        nextCheckAt: delay == null ? null : new Date(now.getTime() + delay * 1000),
      })
      .where(eq(posts.id, post.id));
  }
  return { checkedPosts: due.length, newEngagements };
}

async function pruneRawResponses(db: Db) {
  await db.execute(sql`
    update ${apiCalls} set response = null
    from ${groups}
    where ${apiCalls.groupId} = ${groups.id}
      and ${apiCalls.response} is not null
      and ${apiCalls.at} < now() - make_interval(days => coalesce((${groups.settings}->>'rawRetentionDays')::int, 14))
  `);
}
