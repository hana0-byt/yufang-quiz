#!/bin/bash
# 学习站服务器一键部署：自动更新(cron git pull) + 云同步后端(systemd) + nginx /api 反代
set -e
cd /var/www/study
git fetch -q origin && git reset -q --hard origin/main
mkdir -p /var/lib/study-api
cat > /etc/systemd/system/study-api.service <<'EOF'
[Unit]
Description=Study site cloud sync API
After=network.target
[Service]
ExecStart=/usr/bin/python3 /var/www/study/server/api.py
Restart=always
Environment=STUDY_DB=/var/lib/study-api/study.db
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload && systemctl enable -q --now study-api && systemctl restart study-api
# nginx: 在 server 块里加 /api/ 反代（幂等）
python3 - <<'PY'
import re
p='/etc/nginx/sites-available/study'; s=open(p).read()
if '/api/' not in s:
    s=s.replace('location / {', 'location /api/ { proxy_pass http://127.0.0.1:8787; proxy_set_header Host $host; }\n    location / {', 1)
    if '/api/' not in s:  # 单行配置兜底
        s=s.replace('location /{', 'location /api/{proxy_pass http://127.0.0.1:8787;} location /{', 1)
    open(p,'w').write(s)
print('nginx api location ok')
PY
nginx -t && systemctl reload nginx
# 自动更新：每2分钟拉 GitHub 最新版（后端代码更新后自动重启服务）
cat > /usr/local/bin/study-update.sh <<'EOF'
#!/bin/bash
cd /var/www/study || exit 0
git fetch -q origin || exit 0
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  git reset -q --hard origin/main
  systemctl restart study-api
fi
EOF
chmod +x /usr/local/bin/study-update.sh
( crontab -l 2>/dev/null | grep -v study-update ; echo '*/2 * * * * /usr/local/bin/study-update.sh' ) | crontab -
sleep 1
curl -s http://127.0.0.1:8787/api/health && echo && curl -sk https://study.112926.xyz/api/health && echo && echo '部署完成'
