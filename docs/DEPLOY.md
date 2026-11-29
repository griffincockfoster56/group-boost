# Deploying

Nothing here has been deployed yet. This is the plan.

## 1. Database

Start with Neon (Vercel Marketplace → Neon), or RDS Postgres on AWS. Note that a poller running every 5–10 seconds
keeps the database awake around the clock, so serverless free tiers that bill compute hours won't cover it.

```bash
DATABASE_URL=postgres://... MIGRATE_ON_START=1 pnpm --filter @group-boost/worker loop   # applies migrations once, Ctrl-C
```

## 2. API on Vercel

- Root directory: `apps/api`. Install command: `pnpm install` (the workspace is detected).
- Env: `DATABASE_URL`, `APP_ENCRYPTION_KEY` (`openssl rand -base64 32`), `PUBLIC_API_URL`, `CRON_SECRET`,
  `X_API_MODE=real`, optional `EXPO_ACCESS_TOKEN`.
- `vercel.json` registers a once-a-minute cron that loops for 55s. If you use the AWS poller instead, delete it.

## 3. Poller on AWS (recommended for 5–10s polling)

- Lambda: bundle `apps/worker/src/lambda.ts` (esbuild, Node 22), memory 256 MB, timeout 70s.
- EventBridge Scheduler: `rate(1 minute)` → the Lambda.
- Env: `DATABASE_URL`, `APP_ENCRYPTION_KEY` (same as the API), `TICK_EVERY_MS=5000`, `X_API_MODE=real`.
- Rough compute: about 60s × 256 MB per minute ≈ 1,000 GB-hours per month.
- Alternative: one Fargate task running `apps/worker/src/loop.ts`.

## 4. iOS app

```bash
cd apps/mobile
npx eas-cli@latest init            # writes the EAS project id
npx eas-cli@latest build -p ios    # EAS manages certificates and the APNs key
npx eas-cli@latest submit -p ios
```

Set `EXPO_PUBLIC_API_URL` in `eas.json` build profiles. Universal links for `https://<api>/join/CODE` need an
`apple-app-site-association` file and `associatedDomains`; until then, the invite page opens `groupboost://join/CODE`.
