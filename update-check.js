/* 学习站统一更新提示：各模块 index.html 引入本脚本并带 data-version（当前页版本）
   与 data-version-url（该模块 version.json 路径）。发新版时必须同时升：
   ① 页面 data-version（及 app.js 里 VERSION、资源 ?v=） ② 同目录 version.json 的 version。
   本脚本带时间戳 no-store 拉 version.json，远程版本更新就弹底部提示条，点刷新带参数重载绕缓存。 */
(function () {
  'use strict';
  var script = document.currentScript;
  if (!script) return;
  var LOCAL = script.getAttribute('data-version') || '0.0.0';
  var URL_ = script.getAttribute('data-version-url') || 'version.json';
  if (location.protocol === 'file:') return;

  function isNewer(remote, local) {
    var r = String(remote).split('.').map(Number);
    var l = String(local).split('.').map(Number);
    for (var i = 0; i < Math.max(r.length, l.length); i++) {
      var a = r[i] || 0, b = l[i] || 0;
      if (a !== b) return a > b;
    }
    return false;
  }

  var bar = null;
  function show(v) {
    var dismissed = null;
    try { dismissed = sessionStorage.getItem('update-dismissed-' + location.pathname); } catch (e) {}
    if (dismissed === v.version) return;
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'update-bar';
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:50%;bottom:96px;z-index:9999;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:10px 10px 10px 18px;background:#1b1e25;color:#f2e9d8;border-radius:999px;font-size:13px;font-weight:600;box-shadow:0 12px 30px -10px rgba(0,0,0,.5);max-width:calc(100vw - 28px);font-family:inherit';
      document.body.appendChild(bar);
    }
    bar.innerHTML = '';
    var span = document.createElement('span');
    span.textContent = '网站有更新' + (v.notes ? '：' + v.notes : '') + '（v' + v.version + '）';
    span.style.cssText = 'min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    var reload = document.createElement('button');
    reload.type = 'button';
    reload.textContent = '刷新';
    reload.style.cssText = 'background:#dc2626;color:#fff;border:0;padding:7px 16px;border-radius:999px;font-weight:800;flex:none;cursor:pointer;font-size:13px';
    reload.addEventListener('click', function () {
      location.href = location.pathname + '?u=' + Date.now() + location.hash;
    });
    var dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.textContent = '×';
    dismiss.setAttribute('aria-label', '关闭');
    dismiss.style.cssText = 'background:none;border:0;color:inherit;opacity:.6;font-size:18px;padding:0 6px;flex:none;cursor:pointer';
    dismiss.addEventListener('click', function () {
      try { sessionStorage.setItem('update-dismissed-' + location.pathname, v.version); } catch (e) {}
      if (bar) bar.remove();
      bar = null;
    });
    bar.appendChild(span);
    bar.appendChild(reload);
    bar.appendChild(dismiss);
  }

  function check() {
    fetch(URL_ + '?ts=' + Date.now(), { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('http');
      return res.json();
    }).then(function (v) {
      if (v && v.version && isNewer(v.version, LOCAL)) show(v);
    }).catch(function () {});
  }

  check();
  setInterval(check, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
