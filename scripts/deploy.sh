#!/usr/bin/env bash
# One-shot production deploy for Group Boost on Vercel (Pro plan for the per-minute cron).
#   ./scripts/deploy.sh
# Safe to re-run: existing secrets and the database are kept.
set -euo pipefail

SCOPE="${VERCEL_SCOPE:-griffincockfoster56s-projects}"
API_URL="${API_URL:-https://group-boost-api.vercel.app}"
APP_URL="${APP_URL:-https://boostgroup.vercel.app}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "1/6 Linking the API project"
vercel link --yes --project group-boost-api --scope "$SCOPE" >/dev/null

has_env() { vercel env ls production --scope "$SCOPE" 2>/dev/null | grep -q "^ *$1 "; }
set_env() { # name value
  vercel env rm "$1" production --yes --scope "$SCOPE" >/dev/null 2>&1 || true
  printf '%s' "$2" | vercel env add "$1" production --scope "$SCOPE" >/dev/null
}

echo "2/6 Database (Neon free plan via the Vercel Marketplace)"
if ! has_env DATABASE_URL; then
  vercel integration add neon --plan free_v3 --name group-boost-db -m region=iad1 --no-env-pull --scope "$SCOPE" \
    || vercel integration add neon --name group-boost-db --no-env-pull --scope "$SCOPE"
fi

echo "3/6 Secrets (generated once, never printed)"
has_env APP_ENCRYPTION_KEY || set_env APP_ENCRYPTION_KEY "$(openssl rand -base64 32)"
has_env CRON_SECRET || set_env CRON_SECRET "$(openssl rand -hex 24)"
if ! has_env VAPID_PRIVATE_KEY; then
  keys="$(npx --yes web-push generate-vapid-keys --json)"
  set_env VAPID_PUBLIC_KEY "$(node -e 'console.log(JSON.parse(process.argv[1]).publicKey)' "$keys")"
  set_env VAPID_PRIVATE_KEY "$(node -e 'console.log(JSON.parse(process.argv[1]).privateKey)' "$keys")"
fi
set_env PUBLIC_API_URL "$API_URL"
set_env APP_WEB_URL "$APP_URL"
set_env X_API_MODE real
set_env ALLOW_MOCK_GROUPS 1
set_env VAPID_SUBJECT "mailto:usagriffin@gmail.com"

echo "4/6 Migrations"
tmp="$(mktemp)"; trap 'rm -f "$tmp"' EXIT
vercel env pull "$tmp" --environment=production --yes --scope "$SCOPE" >/dev/null
DATABASE_URL="$(grep '^DATABASE_URL=' "$tmp" | head -1 | cut -d= -f2- | tr -d '"')" pnpm --filter @group-boost/core migrate

echo "5/6 Deploying the API"
vercel deploy --prod --yes --scope "$SCOPE"

echo "6/6 Building and deploying the web app"
(cd apps/mobile && EXPO_PUBLIC_API_URL="$API_URL" EXPO_PUBLIC_APP_URL="$APP_URL" node scripts/build-web.mjs)
(cd apps/mobile/dist && vercel link --yes --project group-boost-app --scope "$SCOPE" >/dev/null && vercel deploy --prod --yes --scope "$SCOPE")

echo
echo "Smoke test:"
curl -fsS "$API_URL/api/push/vapid" && echo
echo "Done. Open $APP_URL on your iPhone in Safari, Share > Add to Home Screen, then open it from the Home Screen."
