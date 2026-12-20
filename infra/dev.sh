#!/usr/bin/env bash
# Runs the whole app locally. Ctrl-C stops everything it started.
#   ./infra/dev.sh             signs in with the local dev login
#   ./infra/dev.sh --cognito   signs in with the real Cognito pool configured in .env.cognito
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose -f infra/docker-compose.dev.yml up -d --wait
[ -d frontend/node_modules ] || (cd frontend && npm ci)

export DB_URL=jdbc:postgresql://localhost:5432/app DB_USER=app DB_PASS=change-me
export REDIS_HOST=localhost REDIS_PASSWORD=change-me KAFKA_BOOTSTRAP=localhost:29092

if [ "${1:-}" = "--cognito" ]; then
  set -a; . ./.env.cognito; set +a
  export COGNITO_ISSUER=$VITE_COGNITO_AUTHORITY COGNITO_CLIENT_ID=$VITE_COGNITO_CLIENT_ID
  mode=development
else
  export COGNITO_ISSUER=http://localhost:9000 COGNITO_CLIENT_ID=dev-client
  mode=devlogin
fi

trap 'trap - EXIT; kill $(jobs -p) 2>/dev/null; wait' EXIT
trap 'exit 130' INT TERM

[ $mode = development ] || node infra/dev-login/server.mjs &
(cd backend && exec ./mvnw -q spring-boot:run) &
(cd frontend && exec node node_modules/vite/bin/vite.js --mode $mode) &
echo "Open http://localhost:5173 once the backend has started (about 30 seconds)."
wait
