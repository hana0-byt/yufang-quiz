#!/usr/bin/env python3
# 学习站进度云同步后端：纯标准库 + SQLite，无第三方依赖
import hashlib
import hmac
import json
import math
import os
import secrets
import sqlite3
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.environ.get("STUDY_DB", "/var/lib/study-api/study.db")
PORT = int(os.environ.get("STUDY_PORT", "8787"))
MAX_BODY = 5_000_000
MAX_VALUE = 2_000_000
RATE_WINDOW = 60.0
RATE_LIMIT = 30

os.makedirs(os.path.dirname(DB), exist_ok=True)

_rate = {}
_rate_lock = threading.Lock()


def rate_ok(ip):
    """登录/注册每分钟每 IP 最多 30 次，挡住最简单的密码爆破/灌注册。"""
    now = time.time()
    with _rate_lock:
        q = [t for t in _rate.get(ip, []) if now - t < RATE_WINDOW]
        ok = len(q) < RATE_LIMIT
        if ok:
            q.append(now)
        _rate[ip] = q
        if len(_rate) > 5000:  # 防内存无限增长，清掉已经没有窗口的 IP
            _rate.clear()
    return ok


def db_connect():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA busy_timeout=5000")
    return c


def init_db():
    c = db_connect()
    try:
        c.execute("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE, salt TEXT, pw TEXT)")
        c.execute("CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER, exp REAL)")
        c.execute("CREATE TABLE IF NOT EXISTS progress(uid INTEGER, k TEXT, v TEXT, ts REAL, PRIMARY KEY(uid,k))")
        c.execute("PRAGMA journal_mode=WAL")
        c.execute("PRAGMA synchronous=NORMAL")
        c.commit()
    finally:
        c.close()


def hash_pw(pw, salt):
    return hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt), 120000).hex()


init_db()


class H(BaseHTTPRequestHandler):
    server_version = "study-api/2.0"

    def send_json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(b)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n < 0 or n > MAX_BODY:
            raise ValueError("too large")
        raw = self.rfile.read(n) if n else b""
        if not raw:
            return {}
        data = json.loads(raw.decode("utf-8"))
        if not isinstance(data, dict):
            raise ValueError("bad json")
        return data

    def token(self):
        a = self.headers.get("Authorization") or ""
        return a[7:].strip() if a.startswith("Bearer ") else ""

    def uid(self, conn):
        t = self.token()
        if not t:
            return None
        r = conn.execute("SELECT uid FROM sessions WHERE token=? AND exp>?", (t, time.time())).fetchone()
        return r[0] if r else None

    def client_ip(self):
        # nginx 会覆盖 X-Real-IP；服务只监听 127.0.0.1，所以这个头客户端伪造不了。
        return (self.headers.get("X-Real-IP") or self.client_address[0] or "unknown").strip()[:64]

    def do_GET(self):
        try:
            self._get()
        except Exception:
            traceback.print_exc()
            try:
                self.send_json(500, {"error": "服务器开小差了，稍后再试"})
            except Exception:
                pass

    def _get(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/health":
            return self.send_json(200, {"ok": True})
        if path == "/api/sync":
            conn = db_connect()
            try:
                uid = self.uid(conn)
                if not uid:
                    return self.send_json(401, {"error": "未登录"})
                rows = conn.execute("SELECT k,v,ts FROM progress WHERE uid=? ORDER BY k", (uid,)).fetchall()
                return self.send_json(200, {"keys": {k: {"v": v, "ts": ts} for k, v, ts in rows}})
            finally:
                conn.close()
        return self.send_json(404, {"error": "not found"})

    def do_POST(self):
        try:
            self._post()
        except Exception:
            traceback.print_exc()
            try:
                self.send_json(500, {"error": "服务器开小差了，稍后再试"})
            except Exception:
                pass

    def _post(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/logout":
            conn = db_connect()
            try:
                t = self.token()
                if t:
                    conn.execute("DELETE FROM sessions WHERE token=?", (t,))
                    conn.commit()
                return self.send_json(200, {"ok": True})
            finally:
                conn.close()
        try:
            d = self.body()
        except Exception:
            return self.send_json(400, {"error": "请求格式不对"})

        if path in ("/api/register", "/api/login"):
            if not rate_ok(self.client_ip()):
                return self.send_json(429, {"error": "操作太频繁，稍等一分钟再试"})
            name = d.get("name")
            pw = d.get("pw")
            if not isinstance(name, str) or not isinstance(pw, str):
                return self.send_json(400, {"error": "请求格式不对"})
            name = name.strip()
            if not (2 <= len(name) <= 20) or not (6 <= len(pw) <= 128) or any(ord(c) < 32 for c in name):
                return self.send_json(400, {"error": "用户名2-20字，密码至少6位"})
            conn = db_connect()
            try:
                if path == "/api/register":
                    salt = secrets.token_hex(16)
                    try:
                        cur = conn.execute("INSERT INTO users(name,salt,pw) VALUES(?,?,?)",
                                           (name, salt, hash_pw(pw, salt)))
                        conn.commit()
                        uid = cur.lastrowid
                    except sqlite3.IntegrityError:
                        conn.rollback()
                        return self.send_json(409, {"error": "用户名已被注册，换一个或直接登录"})
                else:
                    r = conn.execute("SELECT id,salt,pw FROM users WHERE name=?", (name,)).fetchone()
                    # 用户不存在也跑一次 PBKDF2，避免用响应时间猜用户名
                    salt = r[1] if r else ("00" * 16)
                    stored = r[2] if r else ("00" * 32)
                    if not hmac.compare_digest(hash_pw(pw, salt), stored) or r is None:
                        return self.send_json(401, {"error": "用户名或密码不对"})
                    uid = r[0]
                token = secrets.token_urlsafe(32)
                conn.execute("DELETE FROM sessions WHERE exp<=?", (time.time(),))
                conn.execute("INSERT INTO sessions VALUES(?,?,?)", (token, uid, time.time() + 90 * 86400))
                conn.commit()
                return self.send_json(200, {"token": token, "name": name})
            finally:
                conn.close()

        if path == "/api/sync":
            conn = db_connect()
            try:
                uid = self.uid(conn)
                if not uid:
                    return self.send_json(401, {"error": "未登录"})
                keys = d.get("keys") or {}
                if not isinstance(keys, dict):
                    return self.send_json(400, {"error": "请求格式不对"})
                for k, item in keys.items():
                    if not isinstance(k, str) or len(k) > 200 or not isinstance(item, dict):
                        continue
                    v = item.get("v")
                    if not isinstance(v, str) or len(v) > MAX_VALUE:
                        continue
                    try:
                        ts = float(item.get("ts") or 0)
                    except (TypeError, ValueError):
                        continue
                    if not math.isfinite(ts) or ts < 0:
                        continue
                    r = conn.execute("SELECT ts FROM progress WHERE uid=? AND k=?", (uid, k)).fetchone()
                    if not r or ts > r[0]:
                        conn.execute(
                            "INSERT INTO progress(uid,k,v,ts) VALUES(?,?,?,?) "
                            "ON CONFLICT(uid,k) DO UPDATE SET v=excluded.v, ts=excluded.ts",
                            (uid, k, v, ts),
                        )
                conn.commit()
                rows = conn.execute("SELECT k,v,ts FROM progress WHERE uid=? ORDER BY k", (uid,)).fetchall()
                return self.send_json(200, {"keys": {k: {"v": v, "ts": ts} for k, v, ts in rows}})
            finally:
                conn.close()
        return self.send_json(404, {"error": "not found"})


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
