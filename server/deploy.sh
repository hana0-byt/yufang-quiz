#!/bin/bash
# 学习站服务器一键部署 / 再次应用（root 执行）
# 2026-12-24：云同步 API 降权运行；nginx 隐藏 .git / server/；cron 只在代码变化时重启；每日备份 SQLite。
set -euo pipefail
cd /var/www/study
git fetch -q origin
git reset -q --hard origin/main

mkdir -p /var/lib/study-api
id -u studyapi >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin studyapi
chown -R studyapi:studyapi /var/lib/study-api
chmod 700 /var/lib/study-api
chmod 600 /var/lib/study-api/study.db* 2>/dev/null || true
install -m 644 server/study-api.service /etc/systemd/system/study-api.service
systemctl daemon-reload
systemctl enable -q study-api
systemctl restart study-api

cp -a /etc/nginx/sites-available/study "/root/study-nginx-backup-$(date +%Y%m%d-%H%M%S)" 2>/dev/null || true
install -m 644 server/nginx-study.conf /etc/nginx/sites-available/study
ln -sfn /etc/nginx/sites-available/study /etc/nginx/sites-enabled/study
if ! nginx -t; then
  echo "nginx -t FAILED; 请检查 server/nginx-study.conf（证书路径等）" >&2
  exit 1
fi
systemctl reload nginx

install -m 755 server/study-update.sh /usr/local/bin/study-update.sh
install -m 700 server/study-backup.sh /usr/local/bin/study-backup.sh
current=$(crontab -l 2>/dev/null || true)
{
  printf '%s\n' "$current" | grep -v -E 'study-update|study-backup|cd /var/www/study && git pull' || true
  echo '*/2 * * * * /usr/local/bin/study-update.sh >> /var/log/study-update.log 2>&1'
  echo '15 4 * * * /usr/local/bin/study-backup.sh >> /var/log/study-backup.log 2>&1'
} | crontab -

sleep 1
curl -fsS http://127.0.0.1:8787/api/health && echo
curl -fsS https://study.112926.xyz/api/health && echo
echo '部署完成'
