import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export type GroupSettings = {
  /** Points per engagement type. Raw events are always stored, so these can change at any time. */
  weights: { like: number; repost: number; reply: number; quote: number };
  /** Speed bonus decays linearly from +100% at 0s to 0 at this many seconds. */
  speedWindowSec: number;
  /** Whether a member's replies (not just top-level posts) count as posts to boost. */
  includeReplies: boolean;
  /** Keep raw X API responses for this many days (0 = metadata only). */
  rawRetentionDays: number;
  /** Demo group on the simulated X: lists the handles that post and boost on their own. */
  demoMembers?: string[];
};

export const DEFAULT_SETTINGS: GroupSettings = {
  weights: { like: 1, repost: 2, reply: 3, quote: 3 },
  speedWindowSec: 3600,
  includeReplies: false,
  rawRetentionDays: 14,
};

export const groups = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  inviteCode: text("invite_code").notNull().unique(),
  /** The group's own X developer app. Every member signs in through it; it pays for all API usage. */
  xClientId: text("x_client_id").notNull(),
  xClientSecretEnc: text("x_client_secret_enc"),
  xBearerEnc: text("x_bearer_enc").notNull(),
  pollIntervalSec: integer("poll_interval_sec").notNull().default(10),
  settings: jsonb("settings").$type<GroupSettings>().notNull().default(DEFAULT_SETTINGS),
  /** One-time token that makes the first person to sign in the admin. Cleared after use. */
  setupTokenHash: text("setup_token_hash"),
  searchSinceId: text("search_since_id"),
  leaseUntil: ts("lease_until"),
  lastPolledAt: ts("last_polled_at"),
  pausedReason: text("paused_reason"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  xUserId: text("x_user_id").notNull().unique(),
  handle: text("handle").notNull(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["admin", "member"] }).notNull().default("member"),
    /** OAuth tokens are per group because each group is its own X app. */
    accessTokenEnc: text("access_token_enc"),
    refreshTokenEnc: text("refresh_token_enc"),
    tokenExpiresAt: ts("token_expires_at"),
    scopes: text("scopes"),
    joinedAt: ts("joined_at").notNull().defaultNow(),
    removedAt: ts("removed_at"),
  },
  (t) => [uniqueIndex("memberships_group_user").on(t.groupId, t.userId)],
);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: ts("created_at").notNull().defaultNow(),
  lastUsedAt: ts("last_used_at").notNull().defaultNow(),
});

export const oauthStates = pgTable("oauth_states", {
  state: text("state").primaryKey(),
  groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
  codeVerifier: text("code_verifier").notNull(),
  returnTo: text("return_to").notNull(),
  setupToken: text("setup_token"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const devices = pgTable("devices", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  pushToken: text("push_token").notNull().unique(),
  platform: text("platform"),
  createdAt: ts("created_at").notNull().defaultNow(),
  disabledAt: ts("disabled_at"),
});

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
    xPostId: text("x_post_id").notNull(),
    authorUserId: uuid("author_user_id").notNull().references(() => users.id),
    text: text("text").notNull(),
    isReply: boolean("is_reply").notNull().default(false),
    postedAt: ts("posted_at").notNull(),
    discoveredAt: ts("discovered_at").notNull().defaultNow(),
    notifiedAt: ts("notified_at"),
    /** When the author got their "who showed up" summary push. */
    summaryNotifiedAt: ts("summary_notified_at"),
    lastCheckedAt: ts("last_checked_at"),
    nextCheckAt: ts("next_check_at"),
    checkCount: integer("check_count").notNull().default(0),
    replySinceId: text("reply_since_id"),
    publicMetrics: jsonb("public_metrics").$type<Record<string, number>>(),
  },
  (t) => [
    uniqueIndex("posts_group_x").on(t.groupId, t.xPostId),
    index("posts_next_check").on(t.nextCheckAt),
  ],
);

export const ENGAGEMENT_TYPES = ["like", "repost", "reply", "quote"] as const;
export type EngagementType = (typeof ENGAGEMENT_TYPES)[number];

/**
 * One row per (post, member, type, ref). Raw facts only — scores are derived.
 * Likes and reposts have no timestamp in the X API, so we record the window they
 * appeared in: observedAfter (last check without it) < true time <= firstSeenAt.
 */
export const engagements = pgTable(
  "engagements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
    postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id),
    type: text("type", { enum: ENGAGEMENT_TYPES }).notNull(),
    /** Reply/quote post id; empty string for likes and reposts. */
    xRefId: text("x_ref_id").notNull().default(""),
    occurredAt: ts("occurred_at"),
    observedAfter: ts("observed_after"),
    firstSeenAt: ts("first_seen_at").notNull().defaultNow(),
    /** Best estimate of seconds from post to engagement. */
    latencySec: integer("latency_sec").notNull(),
    goneAt: ts("gone_at"),
  },
  (t) => [
    uniqueIndex("engagements_unique").on(t.postId, t.userId, t.type, t.xRefId),
    index("engagements_group_user").on(t.groupId, t.userId),
  ],
);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id),
  sentAt: ts("sent_at").notNull().defaultNow(),
  status: text("status").notNull(),
  detail: text("detail"),
});

/** Every X API call a group pays for. Used for cost visibility and to replay raw data. */
export const apiCalls = pgTable(
  "api_calls",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    status: integer("status").notNull(),
    resultCount: integer("result_count").notNull().default(0),
    durationMs: integer("duration_ms").notNull(),
    at: ts("at").notNull().default(sql`now()`),
    response: jsonb("response"),
    error: text("error"),
  },
  (t) => [index("api_calls_group_at").on(t.groupId, t.at)],
);
