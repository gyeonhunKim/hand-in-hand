#!/usr/bin/env bash
# Runs ON THE SERVER (as root): installs/updates the KChingu engagement API (comments, reactions).
# Usage: setup-api.sh <release-folder-name>
set -euo pipefail
RELEASE="$1"; ROOT=/opt/kchingu-api; DATA=/var/lib/kchingu-api

id kchinguapi >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin kchinguapi
mkdir -p "$DATA"; chown -R kchinguapi:kchinguapi "$DATA"; chmod 750 "$DATA"
[ -f /etc/kchingu-api.env ] || { umask 077; : > /etc/kchingu-api.env; }   # AdminToken=… (written by the workflow)

chmod +x "$ROOT/releases/$RELEASE/KChingu.Api"
ln -sfn "$ROOT/releases/$RELEASE" "$ROOT/current"

cat > /etc/systemd/system/kchingu-api.service <<UNIT
[Unit]
Description=KChingu engagement API
After=network.target

[Service]
User=kchinguapi
WorkingDirectory=$ROOT/current
ExecStart=$ROOT/current/KChingu.Api
Restart=always
RestartSec=5
Environment=ASPNETCORE_ENVIRONMENT=Production
Environment=ASPNETCORE_URLS=http://127.0.0.1:5100
Environment=DataDir=$DATA
EnvironmentFile=-/etc/kchingu-api.env
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DATA

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable kchingu-api >/dev/null 2>&1
systemctl restart kchingu-api
ls -1dt "$ROOT"/releases/*/ | tail -n +4 | xargs -r rm -rf

for i in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:5100/api/health; then echo "API is up"; exit 0; fi
  sleep 2
done
echo "API did not start:"; journalctl -u kchingu-api -n 40 --no-pager; exit 1
