# Architecture

```
 iPhone (Expo)  ──HTTPS──▶  API (Next.js on Vercel)  ──▶  Postgres
      ▲                          │   ▲
      │ push (Expo → APNs)       │   │ same core package
      │                          ▼   │
      └──────────────  Poller (Lambda every minute, loops every 5s)  ──▶  X API (group's own key)
```

## Identity

- A **user** is an X account (`users.x_user_id`). There are no passwords.
- Sign-in always happens *through a group*, because each group is its own X app. `GET /api/auth/x/start?invite=CODE`
  starts OAuth 2.0 + PKCE with that group's client ID. The callback upserts the user, stores the member's encrypted
  tokens on the **membership**, and redirects to `groupboost://auth?session=…&group=…`.
- The app stores the session token in the iOS Keychain (expo-secure-store) and sends it as a bearer token.
- The first person to sign in with a group's one-time **setup token** becomes its admin.

## Tables

| table | what it holds |
|---|---|
| `groups` | name, invite code, X app credentials (encrypted), poll interval, scoring settings, poller cursor and lease |
| `users` | X id, handle, name, avatar |
| `memberships` | role, per-group OAuth tokens (encrypted), joined/removed |
| `sessions`, `oauth_states`, `devices` | app sessions, in-flight sign-ins, Expo push tokens |
| `posts` | every member post detected, when it was posted/discovered/notified, check schedule |
| `engagements` | one row per (post, member, type, ref): exact time if X gives one, else the window it was observed in |
| `notifications` | every push sent, per member, with delivery status |
| `api_calls` | every X request billed to the group: endpoint, status, result count, raw response (pruned after N days) |

## Poller

`runTick()` in `packages/core/src/poller.ts`:

1. Claims every group that is due (`last_polled_at + poll_interval`) with a 30s lease, so any number of pollers
   can run safely.
2. **Discover:** one search per ~20 handles with `since_id`. Inserts new posts (`ON CONFLICT DO NOTHING`); a fresh
   insert sends the push. On a group's first poll, only posts under 10 minutes old trigger a push.
3. **Collect:** up to 25 posts whose `next_check_at` is due. Likers (author's token, refreshed if needed),
   reposters, quotes and replies (search on `conversation_id`). Upserts engagements; likes/reposts that disappear get
   `gone_at`.
4. Schedules the next check from the post's age (`nextCheckDelaySec`).

## Mock X

`packages/core/src/x/mock.ts` implements the same interface. It uses snowflake-style IDs, random posts, and
deterministic per-member engagement delays. A group uses it when `X_API_MODE=mock` or when its client ID is `mock`,
which also suits demo groups for App Review.
