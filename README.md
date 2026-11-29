# Group Boost

Open-source boost groups for X. When anyone in your group posts, everyone else gets a push notification. Group Boost
then tracks who liked, reposted, replied and quoted, how fast they did it, and ranks everyone on a leaderboard.

- **Sign in with X.** No passwords and no separate accounts.
- **Each group brings its own X API key.** Every member signs in through the group's own X developer app, and the poller
  uses that app's bearer token, so X bills the group directly. Whoever runs a Group Boost server pays nothing to X.
- **Every engagement is stored as a raw event.** Scores are computed from that history, so the formula can change at any
  time and be recomputed for every past post.

```
apps/
  api/       Next.js (App Router) API + invite pages. Deploys to Vercel.
  mobile/    Expo (React Native) iOS app. Push notifications via Expo -> APNs.
  worker/    The poller as a loop (ECS/Fly/VM) or an AWS Lambda handler.
packages/
  core/      Database schema (Drizzle/Postgres), X API client (real + mock), poller, scoring, services.
design/      Five clickable design directions for the app (static HTML).
docs/        Architecture and deployment notes.
```

## Try it

- **Demo group:** on the start screen, tap **Try a demo group**. Five simulated members post and boost on their own,
  so you can see the feed, notifications, post activity and leaderboard without an X developer account. Demo groups
  run on a simulated X and need `ALLOW_MOCK_GROUPS=1` on the server.
- **Web app on iPhone:** open the web app in Safari, tap Share, then Add to Home Screen, and open it from the Home
  Screen. Then tap **Turn on notifications**. iOS only delivers web push to apps on the Home Screen (iOS 16.4+).
- **Native iOS app:** `cd apps/mobile && npx eas-cli@latest build -p ios` (needs an Expo account and an Apple
  developer account).

## Quick start (no X key needed)

Local dev runs against a **mock X** (fake posts and engagement) and an **embedded Postgres** (PGlite in `.data/`).
Nothing needs to be installed except Node 22+ and pnpm.

```bash
pnpm install
cp .env.example apps/api/.env.local
pnpm dev                 # API on http://localhost:3000
pnpm dev:ticker          # in a second terminal: polls every 5s
pnpm mobile              # Expo dev server; press i for the iOS simulator
```

Then in the app, choose **Start a group** and enter `mock` for the client ID and bearer token. The mock sign-in page lets
you pick any handle. Open a few browser windows on `http://localhost:3000/join/<CODE>` to add more members, and posts
and engagement start arriving.

Tests: `pnpm test` (scoring, query building, and a full create → sign in → poll → score run on an in-memory database).

## Setting up a real group

1. The group admin creates an app at [developer.x.com](https://developer.x.com) on a paid plan (pay-per-use or a
   monthly tier; reading posts is not included in the free tier).
2. In the app's settings, turn on OAuth 2.0 (type: Web App, confidential client) and add the callback URL
   `https://<your-api>/api/auth/x/callback`.
3. In Group Boost, choose **Start a group**, then paste the OAuth 2.0 Client ID, the Client Secret and the app's Bearer
   Token. Keys are encrypted at rest (AES-256-GCM) and never sent to phones.
4. Share the invite code or link. Each member signs in with X through the group's app (scopes: `tweet.read users.read like.read offline.access`).

### Why each member signs in through the group's app

X made likes private in 2024: only a post's author can see who liked it. Because every member signs in, the poller can
use each author's own token to list the likers of their posts. Reposts, replies and quotes are public and use the
group's bearer token.

### What it costs the group

The admin's settings screen shows an estimate. Roughly:

| | Requests per month |
|---|---|
| Watching for new posts every 10s (up to ~20 members per search query) | ~259,000 |
| Tracking engagement on each post (about 100 checks over 48 hours, 4 calls each) | ~400 per post |

The polling interval (5s / 10s / 30s / 60s) is a per-group setting. Every call is logged in `api_calls`, so the admin
sees actual usage too.

## How it works

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). In short:

1. **Detect posts.** Each poll, the worker runs one X search per group (`from:a OR from:b ... -is:retweet`) with
   `since_id`, so empty polls return nothing new. A new post is stored, and everyone else in the group gets a push.
2. **Collect engagement.** Each post is re-checked on a decaying schedule (every 30s for 10 minutes, every 2 minutes
   for the first hour, then every 15 minutes, then hourly until 48 hours). Each check fetches likers (with the author's
   token), reposters, quotes and replies.
3. **Store raw events.** Replies and quotes have exact timestamps. Likes and reposts don't, so each one records the
   window it appeared in (`observed_after`, `first_seen_at`), and its latency is the midpoint of that window. Un-likes
   are recorded too.
4. **Score.** `points = Σ weight[type] × (1 + speed bonus)`, where the speed bonus falls linearly from +100% at 0s to
   0 at 60 minutes. `score = points × participation`, where participation is the share of the group's posts you
   engaged with. Weights and the speed window are per-group settings.

## Deploying

- **Everything on Vercel in one command:** `./scripts/deploy.sh` creates a free Neon database through the Vercel
  Marketplace, generates the secrets (encryption key, cron secret, Web Push keys), runs migrations, deploys the
  API, and builds and deploys the installable web app. It's safe to re-run.
- **API:** Vercel. Set `DATABASE_URL`, `APP_ENCRYPTION_KEY`, `PUBLIC_API_URL`, `APP_WEB_URL`, `CRON_SECRET`,
  `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `X_API_MODE=real`.
- **Database:** any Postgres. Neon (Vercel Marketplace) is the easiest start; RDS when moving to AWS. Run
  migrations with `MIGRATE_ON_START=1` once, or `drizzle-kit migrate`.
- **Poller:** a cron can't run more often than once a minute, so sub-minute polling needs one of:
  - AWS Lambda (`apps/worker/src/lambda.ts`) run every minute by EventBridge Scheduler, looping every 5s for 55s.
    This is the recommended option.
  - A small always-on container running `apps/worker/src/loop.ts`.
  - Vercel Cron hitting `/api/cron/tick?loop=55` every minute (included in `apps/api/vercel.json`; needs Vercel Pro).
- **iOS app:** `eas build -p ios` then `eas submit`. Set `EXPO_PUBLIC_API_URL` and the EAS project ID in `app.json`.

Details in [docs/DEPLOY.md](docs/DEPLOY.md).

## A note on X's rules

X's platform manipulation policy covers coordinated engagement. Group Boost never likes or reposts on anyone's behalf:
it only notifies people and opens the post in X, and members engage themselves. Group admins are responsible for how
their group and their X developer app are used.

## License

MIT
