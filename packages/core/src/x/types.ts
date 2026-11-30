export type XPost = {
  id: string;
  authorId: string;
  authorHandle?: string;
  text: string;
  createdAt: Date;
  conversationId?: string;
  isReply: boolean;
  isRetweet: boolean;
  publicMetrics?: Record<string, number>;
};

export type XUser = { id: string; handle: string; name?: string; avatarUrl?: string };

export type XTokens = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scope?: string;
};

export type ApiCallLog = {
  endpoint: string;
  status: number;
  resultCount: number;
  durationMs: number;
  response?: unknown;
  error?: string;
};

export type XAppCredentials = { clientId: string; clientSecret?: string; bearerToken: string };

/** Everything Group Boost needs from X. Real and mock implementations share this. */
export interface XApi {
  authorizeUrl(params: { redirectUri: string; state: string; codeChallenge: string }): string;
  exchangeCode(params: { code: string; redirectUri: string; codeVerifier: string }): Promise<XTokens>;
  refresh(refreshToken: string): Promise<XTokens>;
  me(accessToken: string): Promise<XUser>;
  /** New posts from any of these handles since sinceId (app bearer). */
  searchFrom(handles: string[], opts: { sinceId?: string; includeReplies: boolean }): Promise<XPost[]>;
  /** Most recent likers of a post (one page, up to 100). Only works with the post author's own user token. */
  likingUsers(postId: string, authorAccessToken: string): Promise<string[]>;
  repostedBy(postId: string): Promise<string[]>;
  quotes(postId: string): Promise<XPost[]>;
  /** Replies in a conversation, only from these handles (keeps cost tied to the group, not the post's popularity). */
  replies(conversationId: string, sinceId: string | undefined, fromHandles: string[]): Promise<XPost[]>;
}

export const X_SCOPES = ["tweet.read", "users.read", "like.read", "offline.access"];
