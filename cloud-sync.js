/* 学习站进度云同步：仅在自有服务器（/api/health 可用）时显示，GitHub Pages 上自动隐藏 */
(function () {
  var KEYS = ['yaoli-yati-v1','patho-review-v1','zhenduan-review-v1','yufang-quiz-v2','jineng-quiz-share-v1','daily-language-lab-v1'];
  var TS_KEY = 'cloud-sync-ts-v1', AUTH_KEY = 'cloud-sync-auth-v1';
  function ls(k){ try{return localStorage.getItem(k)}catch(e){return null} }
  function set(k,v){ try{localStorage.setItem(k,v)}catch(e){} }
  function tsMap(){ try{return JSON.parse(ls(TS_KEY)||'{}')}catch(e){return{}} }
  function auth(){ try{return JSON.parse(ls(AUTH_KEY)||'null')}catch(e){return null} }
  var lastHash = '';
  function snapshot(){
    var t = tsMap(), out = {}, changed = false;
    KEYS.forEach(function(k){
      var v = ls(k); if (v == null) return;
      var h = v.length + ':' + v.slice(0,64);
      if (!t[k] || t[k].h !== h){ t[k] = {h:h, ts:Date.now()}; changed = true; }
      out[k] = {v:v, ts:t[k].ts};
    });
    if (changed) set(TS_KEY, JSON.stringify(t));
    return out;
  }
  function applyRemote(keys){
    var t = tsMap(), dirty = false;
    Object.keys(keys||{}).forEach(function(k){
      if (KEYS.indexOf(k) < 0) return;
      if (!t[k] || keys[k].ts > t[k].ts){
        set(k, keys[k].v);
        t[k] = {h: keys[k].v.length + ':' + keys[k].v.slice(0,64), ts: keys[k].ts};
        dirty = true;
      }
    });
    set(TS_KEY, JSON.stringify(t));
    return dirty;
  }
  function sync(reloadIfChanged){
    var a = auth(); if (!a) return Promise.resolve();
    return fetch('/api/sync', {method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+a.token},
      body: JSON.stringify({keys: snapshot()})})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if (d && applyRemote(d.keys) && reloadIfChanged) location.reload();
        lastHash = JSON.stringify(snapshot()).length + '';
      }).catch(function(){});
  }
  function pill(){
    var a = auth();
    var el = document.createElement('button');
    el.id = 'cloud-sync-pill';
    el.textContent = a ? ('☁ ' + a.name + ' · 已同步') : '☁ 登录同步进度';
    el.style.cssText = 'position:fixed;right:14px;bottom:84px;z-index:9999;padding:8px 14px;border-radius:999px;border:1px solid rgba(0,0,0,.15);background:#fffdfa;color:#21242c;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.18);cursor:pointer';
    el.onclick = function(){ a ? menu(el) : loginBox(el); };
    document.body.appendChild(el);
    return el;
  }
  function menu(el){
    if (confirm('已登录 ' + auth().name + '，进度自动同步。\n点确定退出登录（本地进度保留）。')){
      localStorage.removeItem(AUTH_KEY); el.textContent = '☁ 登录同步进度';
      el.onclick = function(){ loginBox(el); };
    }
  }
  function loginBox(el){
    var name = prompt('用户名（新用户自动注册）'); if (!name) return;
    var pw = prompt('密码（至少6位，记住它，换手机靠它找回进度）'); if (!pw) return;
    function go(path){
      return fetch(path, {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({name:name.trim(), pw:pw})})
        .then(function(r){ return r.json().then(function(d){ return {ok:r.ok, d:d}; }); });
    }
    go('/api/login').then(function(res){
      if (res.ok) return res;
      if (res.d.error && res.d.error.indexOf('不对') >= 0) return go('/api/register');
      return res;
    }).then(function(res){
      if (!res.ok){ alert(res.d.error || '失败，请重试'); return; }
      set(AUTH_KEY, JSON.stringify({token:res.d.token, name:res.d.name}));
      el.textContent = '☁ ' + res.d.name + ' · 同步中…';
      sync(true).then(function(){ el.textContent = '☁ ' + res.d.name + ' · 已同步'; });
      el.onclick = function(){ menu(el); };
    }).catch(function(){ alert('连不上服务器，请稍后再试'); });
  }
  fetch('/api/health').then(function(r){
    if (!r.ok) return;
    var el = pill();
    if (auth()) sync(true);
    setInterval(function(){
      if (!auth()) return;
      var h = JSON.stringify(snapshot()).length + '';
      if (h !== lastHash) sync(false);
    }, 5000);
    document.addEventListener('visibilitychange', function(){ if (document.hidden) sync(false); });
  }).catch(function(){});
})();
