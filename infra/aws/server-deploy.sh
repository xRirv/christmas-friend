#!/usr/bin/env bash
# Runs ON the EC2 server as root, started by publish.sh. Safe to run again.
set -euo pipefail
: "${PUBLIC_URL:?}" "${DB_HOST:?}" "${COGNITO_POOL:?}" "${COGNITO_CLIENT_ID:?}" "${COGNITO_DOMAIN:?}"
export AWS_DEFAULT_REGION=ap-south-1
COMPOSE_VERSION=v2.39.4
cd "$(dirname "$0")/../.."

dnf install -y -q docker
systemctl enable --now docker
plugins=/usr/local/lib/docker/cli-plugins
if [ ! -x $plugins/docker-compose ]; then
  mkdir -p $plugins
  url=https://github.com/docker/compose/releases/download/$COMPOSE_VERSION/docker-compose-linux-x86_64
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/docker-compose-linux-x86_64" "$url"
  curl -fsSL -o "$tmp/sum" "$url.sha256"
  (cd "$tmp" && sha256sum -c sum)
  install -m 755 "$tmp/docker-compose-linux-x86_64" $plugins/docker-compose
  rm -rf "$tmp"
fi

secret() { aws ssm get-parameter --with-decryption --name "/christmas-friend/$1" --query Parameter.Value --output text; }
DB_PASS=$(secret db-pass) REDIS_PASSWORD=$(secret redis-pass) ORIGIN_SECRET=$(secret origin-secret)
ISSUER=https://cognito-idp.$AWS_DEFAULT_REGION.amazonaws.com/$COGNITO_POOL
umask 077
cat > .env <<ENV
AWS_REGION=$AWS_DEFAULT_REGION
DB_URL=jdbc:postgresql://$DB_HOST:5432/app?sslmode=require
DB_USER=app
DB_PASS=$DB_PASS
REDIS_HOST=redis
REDIS_PASSWORD=$REDIS_PASSWORD
KAFKA_BOOTSTRAP=kafka:9092
COGNITO_ISSUER=$ISSUER
COGNITO_CLIENT_ID=$COGNITO_CLIENT_ID
ORIGIN_CHECK=on
ORIGIN_SECRET=$ORIGIN_SECRET
VITE_COGNITO_AUTHORITY=$ISSUER
VITE_COGNITO_CLIENT_ID=$COGNITO_CLIENT_ID
VITE_COGNITO_DOMAIN=$COGNITO_DOMAIN
VITE_REDIRECT_URI=$PUBLIC_URL/
ENV

# Plain "docker build", because "compose build" needs a newer buildx than Amazon Linux ships.
docker build -q -t christmas-friend-backend -f backend/Dockerfile .
docker build -q -t christmas-friend-nginx -f frontend/Dockerfile \
  --build-arg VITE_COGNITO_AUTHORITY="$ISSUER" --build-arg VITE_COGNITO_CLIENT_ID="$COGNITO_CLIENT_ID" \
  --build-arg VITE_COGNITO_DOMAIN="$COGNITO_DOMAIN" --build-arg VITE_REDIRECT_URI="$PUBLIC_URL/" .
# Create the log group first: containers starting together would race to create it, and one would fail.
group=$(aws logs create-log-group --log-group-name /christmas-friend 2>&1) ||
  grep -q ResourceAlreadyExistsException <<<"$group" || { echo "$group"; exit 1; }
docker compose --env-file .env -f infra/docker-compose.yml -f infra/docker-compose.aws.yml \
  up -d --no-build --wait --wait-timeout 300
docker compose --env-file .env -f infra/docker-compose.yml -f infra/docker-compose.aws.yml ps --format '{{.Service}} {{.Status}}'
echo DEPLOYED
