#!/usr/bin/env bash
# Runs ON THE SERVER (as root) on every deploy. Safe to run repeatedly.
# Usage: setup.sh <domain> <release-folder-name> [fallback-domain]
set -euo pipefail
DOMAIN="$1"; RELEASE="$2"; FALLBACK="${3:-}"; ROOT=/var/www/koreakorean
export DEBIAN_FRONTEND=noninteractive

command -v caddy >/dev/null || { apt-get update -q && apt-get install -y -q caddy; }

# The old Hand in Hand app is retired: stop it, keep its data untouched for now.
if systemctl list-unit-files hand-in-hand.service >/dev/null 2>&1; then
  systemctl disable --now hand-in-hand.service >/dev/null 2>&1 || true
fi

ln -sfn "$ROOT/releases/$RELEASE" "$ROOT/current"
chmod -R a+rX "$ROOT/releases/$RELEASE"

# Does DOMAIN already point at this server? Then the old address can redirect to it.
MY_IP=$(curl -fsS -4 --max-time 5 https://ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')
DNS_IP=$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)

# 301s for merged posts (generated from src/data/redirects.json by tools/make_caddy_redirects.mjs, copied by deploy).
REDIRECTS=""
[ -s /var/www/koreakorean/redirects.caddy ] && REDIRECTS="    import /var/www/koreakorean/redirects.caddy
"

SITE_BLOCK="    encode gzip
    @retired path_regexp retired ^/(pt|th|ru|vi)/(.*)$
    redir @retired /{re.retired.2} permanent
${REDIRECTS}    reverse_proxy /api/* 127.0.0.1:5100
    root * $ROOT/current
    file_server
    handle_errors {
        rewrite * /404.html
        file_server
    }
    header Strict-Transport-Security \"max-age=31536000\"
    header X-Content-Type-Options nosniff
    header Referrer-Policy strict-origin-when-cross-origin
    header X-Frame-Options SAMEORIGIN
    header /_astro/* Cache-Control \"public, max-age=31536000, immutable\"
    @media path /photos/* /covers/* /pins/* /guides/* /downloads/* *.webp *.jpg *.png *.svg *.woff2
    header @media Cache-Control \"public, max-age=604800\""

{
  echo "$DOMAIN {"
  echo "$SITE_BLOCK"
  echo "}"
  # Someone typing the bare server IP gets sent to the real (HTTPS) address.
  echo "http://$MY_IP {"
  echo "    redir https://$DOMAIN{uri} permanent"
  echo "}"
  echo "www.$DOMAIN {"
  echo "    redir https://$DOMAIN{uri} permanent"
  echo "}"
  if [ -n "$FALLBACK" ]; then
    echo "$FALLBACK {"
    if [ -n "$DNS_IP" ] && [ "$DNS_IP" = "$MY_IP" ]; then
      echo "    redir https://$DOMAIN{uri} permanent"
    else
      echo "$SITE_BLOCK"
    fi
    echo "}"
  fi
} > /etc/caddy/Caddyfile

caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
systemctl reload caddy 2>/dev/null || systemctl restart caddy

ls -1dt "$ROOT"/releases/*/ | tail -n +4 | xargs -r rm -rf
echo "Deployed $RELEASE. $DOMAIN resolves to: ${DNS_IP:-nothing yet} (this server: $MY_IP)"
