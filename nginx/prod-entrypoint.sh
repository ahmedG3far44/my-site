#!/bin/sh
set -e

export DOMAIN="${DOMAIN:-ahmedg3far.site}"
export SERVER_NAMES="${SERVER_NAMES:-$DOMAIN www.$DOMAIN}"

CERT_DIR="/etc/letsencrypt/live/${DOMAIN}"
FULLCHAIN="${CERT_DIR}/fullchain.pem"
PRIVKEY="${CERT_DIR}/privkey.pem"
TARGET_CONF="/etc/nginx/conf.d/default.conf"

render_config() {
  if [ -f "$FULLCHAIN" ] && [ -f "$PRIVKEY" ]; then
    echo "[nginx-prod] SSL certificate found for ${DOMAIN}. Enabling HTTPS config."
    envsubst '${DOMAIN} ${SERVER_NAMES}' < /etc/nginx/templates-custom/prod.ssl.conf.template > "$TARGET_CONF"
    CURRENT_MODE="ssl"
  else
    echo "[nginx-prod] No SSL certificate found yet at ${FULLCHAIN}."
    echo "[nginx-prod] Starting in HTTP ACME-bootstrap mode so Certbot can verify ${DOMAIN}."
    envsubst '${DOMAIN} ${SERVER_NAMES}' < /etc/nginx/templates-custom/prod.bootstrap.conf.template > "$TARGET_CONF"
    CURRENT_MODE="bootstrap"
  fi
}

render_config

# Background watcher:
# 1. If started in bootstrap mode, detects newly issued cert within 15s and hot-switches to HTTPS.
# 2. Once in SSL mode, reloads Nginx every 6h to pick up Certbot certificate renewals.
(
  while :; do
    if [ "$CURRENT_MODE" = "bootstrap" ]; then
      sleep 15
      if [ -f "$FULLCHAIN" ] && [ -f "$PRIVKEY" ]; then
        echo "[nginx-prod] New SSL certificate detected for ${DOMAIN}! Switching to HTTPS and reloading..."
        envsubst '${DOMAIN} ${SERVER_NAMES}' < /etc/nginx/templates-custom/prod.ssl.conf.template > "$TARGET_CONF"
        if nginx -t; then
          nginx -s reload
          CURRENT_MODE="ssl"
          echo "[nginx-prod] HTTPS is now active for ${DOMAIN}."
        else
          echo "[nginx-prod] SSL config test failed; keeping bootstrap config."
          envsubst '${DOMAIN} ${SERVER_NAMES}' < /etc/nginx/templates-custom/prod.bootstrap.conf.template > "$TARGET_CONF"
        fi
      fi
    else
      sleep 6h
      echo "[nginx-prod] Periodic reload to pick up any renewed SSL certificates..."
      nginx -s reload || true
    fi
  done
) &

exec nginx -g "daemon off;"
