#!/usr/bin/env bash
# Runs ON THE SERVER (as root) on every deploy. Safe to run repeatedly.
# Usage: setup.sh <domain> <release-folder-name>
set -euo pipefail
DOMAIN="$1"; RELEASE="$2"; ROOT=/var/www/koreakorean
export DEBIAN_FRONTEND=noninteractive

command -v caddy >/dev/null || { apt-get update -q && apt-get install -y -q caddy; }

# The old Hand in Hand app is retired: stop it, keep its data untouched for now.
if systemctl list-unit-files hand-in-hand.service >/dev/null 2>&1; then
  systemctl disable --now hand-in-hand.service >/dev/null 2>&1 || true
fi

ln -sfn "$ROOT/releases/$RELEASE" "$ROOT/current"
chmod -R a+rX "$ROOT/releases/$RELEASE"

cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
    encode gzip
    root * $ROOT/current
    file_server
    handle_errors {
        rewrite * /404.html
        file_server
    }
    header /_astro/* Cache-Control "public, max-age=31536000, immutable"
}
CADDY
systemctl reload caddy 2>/dev/null || systemctl restart caddy

ls -1dt "$ROOT"/releases/*/ | tail -n +4 | xargs -r rm -rf
echo "Deployed $RELEASE to https://$DOMAIN"
