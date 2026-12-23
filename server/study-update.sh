#!/bin/bash
# Study site auto update from GitHub main (cron every 2 min)
exec 9>/run/study-update.lock
flock -n 9 || exit 0
cd /var/www/study || exit 0
before=$(git rev-parse --short HEAD 2>/dev/null)
git fetch -q origin || exit 0
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  git reset -q --hard origin/main
  systemctl restart study-api
  echo "$(date '+%F %T') update $before -> $(git rev-parse --short HEAD)"
fi
