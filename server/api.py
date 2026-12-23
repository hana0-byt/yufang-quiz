#!/usr/bin/env python3
# 学习站进度云同步后端：纯标准库 + SQLite，无第三方依赖
import json, os, sqlite3, hashlib, secrets, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.environ.get("STUDY_DB", "/var/lib/study-api/study.db")
PORT = int(os.environ.get("STUDY_PORT", "8787"))
os.makedirs(os.path.dirname(DB), exist_ok=True)
db = sqlite3.connect(DB, check_same_thread=False)
db.execute("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE, salt TEXT, pw TEXT)")
db.execute("CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER, exp REAL)")
db.execute("CREATE TABLE IF NOT EXISTS progress(uid INTEGER, k TEXT, v TEXT, ts REAL, PRIMARY KEY(uid,k))")
db.commit()

def hash_pw(pw, salt):
    return hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt), 120000).hex()

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send_json(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers(); self.wfile.write(b)
    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > 5_000_000: raise ValueError("too large")
        return json.loads(self.rfile.read(n) or b"{}")
    def uid(self):
        t = (self.headers.get("Authorization") or "").replace("Bearer ", "")
        r = db.execute("SELECT uid FROM sessions WHERE token=? AND exp>?", (t, time.time())).fetchone()
        return r[0] if r else None
    def do_GET(self):
        if self.path == "/api/health":
            return self.send_json(200, {"ok": True})
        if self.path == "/api/sync":
            uid = self.uid()
            if not uid: return self.send_json(401, {"error": "未登录"})
            rows = db.execute("SELECT k,v,ts FROM progress WHERE uid=?", (uid,)).fetchall()
            return self.send_json(200, {"keys": {k: {"v": v, "ts": ts} for k, v, ts in rows}})
        self.send_json(404, {"error": "not found"})
    def do_POST(self):
        try: d = self.body()
        except Exception: return self.send_json(400, {"error": "请求格式不对"})
        if self.path in ("/api/register", "/api/login"):
            name = str(d.get("name", "")).strip(); pw = str(d.get("pw", ""))
            if not (2 <= len(name) <= 20) or len(pw) < 6:
                return self.send_json(400, {"error": "用户名2-20字，密码至少6位"})
            if self.path == "/api/register":
                salt = secrets.token_hex(16)
                try:
                    cur = db.execute("INSERT INTO users(name,salt,pw) VALUES(?,?,?)", (name, salt, hash_pw(pw, salt)))
                    db.commit(); uid = cur.lastrowid
                except sqlite3.IntegrityError:
                    return self.send_json(409, {"error": "用户名已被注册，换一个或直接登录"})
            else:
                r = db.execute("SELECT id,salt,pw FROM users WHERE name=?", (name,)).fetchone()
                if not r or hash_pw(pw, r[1]) != r[2]:
                    return self.send_json(401, {"error": "用户名或密码不对"})
                uid = r[0]
            token = secrets.token_urlsafe(32)
            db.execute("INSERT INTO sessions VALUES(?,?,?)", (token, uid, time.time() + 90*86400)); db.commit()
            return self.send_json(200, {"token": token, "name": name})
        if self.path == "/api/sync":
            uid = self.uid()
            if not uid: return self.send_json(401, {"error": "未登录"})
            for k, item in (d.get("keys") or {}).items():
                if not isinstance(item, dict) or len(str(item.get("v", ""))) > 2_000_000: continue
                ts = float(item.get("ts") or 0)
                r = db.execute("SELECT ts FROM progress WHERE uid=? AND k=?", (uid, k)).fetchone()
                if not r or ts > r[0]:
                    db.execute("INSERT OR REPLACE INTO progress VALUES(?,?,?,?)", (uid, k, str(item["v"]), ts))
            db.commit()
            rows = db.execute("SELECT k,v,ts FROM progress WHERE uid=?", (uid,)).fetchall()
            return self.send_json(200, {"keys": {k: {"v": v, "ts": ts} for k, v, ts in rows}})
        self.send_json(404, {"error": "not found"})

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
