#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# First-Time Let's Encrypt SSL Bootstrap for Production (ahmedg3far.site)
#
# Prerequisites:
#   1. DNS A record for ahmedg3far.site points to this server's public IP.
#   2. Ports 80 and 443 are open in the firewall.
#   3. `.env.prod` and `env/prod/{mongo,server,client,nginx}.env` are configured.
#
# Usage:
#   chmod +x scripts/init-letsencrypt.sh
#   ./scripts/init-letsencrypt.sh
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ENV_FILE="${ENV_FILE:-.env.prod}"
if [ ! -f "$ENV_FILE" ]; then
  echo "Error: $ENV_FILE not found. Copy .env.prod.example to .env.prod first."
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

DOMAIN="${DOMAIN:-ahmedg3far.site}"
CERTBOT_EMAIL="${CERTBOT_EMAIL:-}"
CERTBOT_STAGING="${CERTBOT_STAGING:-0}"
EXTRA_DOMAINS="${EXTRA_DOMAINS:-}"

if [ -z "$CERTBOT_EMAIL" ]; then
  echo "Error: CERTBOT_EMAIL must be set in $ENV_FILE (e.g., admin@ahmedg3far.site)."
  exit 1
fi

COMPOSE_CMD=(docker compose --env-file "$ENV_FILE" -f docker-compose.yml -f docker-compose.prod.yml)

echo "==> Building and starting production stack (HTTP ACME-bootstrap mode)..."
"${COMPOSE_CMD[@]}" up -d --build mongo_db express_server react_client nginx

echo "==> Waiting for nginx container to become healthy..."
for i in $(seq 1 30); do
  status="$(docker inspect --format '{{.State.Health.Status}}' nginx 2>/dev/null || echo "starting")"
  if [ "$status" = "healthy" ]; then
    echo "    nginx is healthy."
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "Error: nginx did not become healthy in time (status=$status)."
    docker logs --tail 50 nginx
    exit 1
  fi
  sleep 2
done

DOMAIN_ARGS=(-d "$DOMAIN")
if [ -n "$EXTRA_DOMAINS" ]; then
  for d in $(echo "$EXTRA_DOMAINS" | tr ',' ' '); do
    if [ -n "$d" ]; then
      if command -v getent >/dev/null 2>&1 && ! getent hosts "$d" >/dev/null 2>&1; then
        echo "Warning: '$d' does not resolve in DNS yet. Add an A/CNAME record for '$d' or remove it from EXTRA_DOMAINS in $ENV_FILE."
      fi
      DOMAIN_ARGS+=(-d "$d")
    fi
  done
fi

STAGING_ARG=()
if [ "$CERTBOT_STAGING" != "0" ]; then
  echo "==> CERTBOT_STAGING=$CERTBOT_STAGING: requesting a staging (test) certificate..."
  STAGING_ARG=(--staging)
fi

echo "==> Requesting Let's Encrypt SSL certificate for: ${DOMAIN_ARGS[*]}"
"${COMPOSE_CMD[@]}" run --rm --entrypoint "" certbot \
  certbot certonly --webroot \
    -w /var/www/certbot \
    --email "$CERTBOT_EMAIL" \
    --agree-tos \
    --no-eff-email \
    --non-interactive \
    --expand \
    --keep-until-expiring \
    "${STAGING_ARG[@]}" \
    "${DOMAIN_ARGS[@]}"

echo "==> Starting certbot auto-renewal service and reloading nginx with SSL..."
"${COMPOSE_CMD[@]}" up -d certbot
"${COMPOSE_CMD[@]}" restart nginx

echo ""
echo "Done! SSL is active for https://${DOMAIN}"
echo "  - Client:  https://${DOMAIN}/"
echo "  - API:     https://${DOMAIN}/api/v1/"
echo "  - Uploads: https://${DOMAIN}/uploads/"
