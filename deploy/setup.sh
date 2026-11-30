#!/usr/bin/env bash
# Runs ON THE SERVER (as root) on every deploy. Safe to run again and again.
# Usage: setup.sh <domain> <release-folder-name>
set -euo pipefail

DOMAIN="$1"
RELEASE="$2"
APP_ROOT=/opt/hand-in-hand
DATA=/var/lib/hand-in-hand
export DEBIAN_FRONTEND=noninteractive

# 1. System packages: Caddy (HTTPS + reverse proxy) and a firewall.
if ! command -v caddy >/dev/null || ! command -v ufw >/dev/null; then
  apt-get update -q
  apt-get install -y -q caddy ufw curl
fi

# 2. A dedicated, unprivileged user owns the app's data.
id handinhand >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin handinhand
mkdir -p "$DATA/photos" "$DATA/keys"
chown -R handinhand:handinhand "$DATA"
chmod 750 "$DATA"

# 3. Point "current" at the new release.
chmod +x "$APP_ROOT/releases/$RELEASE/HandInHand"
ln -sfn "$APP_ROOT/releases/$RELEASE" "$APP_ROOT/current"

# 4. Run the app as a service that restarts on failure and on reboot.
cat > /etc/systemd/system/hand-in-hand.service <<UNIT
[Unit]
Description=Hand in Hand
After=network.target

[Service]
User=handinhand
WorkingDirectory=$APP_ROOT/current
ExecStart=$APP_ROOT/current/HandInHand
Restart=always
RestartSec=5
Environment=ASPNETCORE_ENVIRONMENT=Production
Environment=ASPNETCORE_URLS=http://127.0.0.1:5000
Environment=ConnectionStrings__DefaultConnection=DataSource=$DATA/app.db;Cache=Shared
Environment=Photos__Folder=$DATA/photos
Environment=DataProtection__KeysFolder=$DATA/keys
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT

# 5. Caddy gets a free HTTPS certificate automatically and forwards to the app.
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
    encode gzip
    reverse_proxy 127.0.0.1:5000
}
CADDY

# 6. Firewall: only SSH and web traffic.
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null

systemctl daemon-reload
systemctl enable hand-in-hand caddy >/dev/null 2>&1
systemctl restart hand-in-hand
systemctl reload caddy 2>/dev/null || systemctl restart caddy

# 7. Keep only the 3 newest releases.
ls -1dt "$APP_ROOT"/releases/*/ | tail -n +4 | xargs -r rm -rf

# 8. Health check: fail the deploy if the app does not answer.
for i in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:5000/; then echo "App is up: https://$DOMAIN"; exit 0; fi
  sleep 2
done
echo "App did not start. Recent logs:"; journalctl -u hand-in-hand -n 50 --no-pager
exit 1
