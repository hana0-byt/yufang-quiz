#!/bin/bash
# Daily online backup of the SQLite database, keep 14 days.
set -euo pipefail
umask 077
D=/var/backups/study-api
mkdir -p "$D"
python3 - <<'PY'
import sqlite3, time
src = "/var/lib/study-api/study.db"
dst = "/var/backups/study-api/study-%s.db" % time.strftime("%Y%m%d-%H%M%S")
s = sqlite3.connect(src)
d = sqlite3.connect(dst)
s.backup(d)
d.close()
s.close()
PY
find "$D" -maxdepth 1 -name 'study-*.db' -type f -mtime +14 -delete
