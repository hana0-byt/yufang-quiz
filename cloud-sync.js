/* 学习站进度云同步：仅在自有服务器（/api/health 可用）时显示，GitHub Pages 上自动隐藏 */
(function () {
  var KEYS = ['yaoli-review-v1','yaoli-yati-v1','patho-review-v1','zhenduan-review-v1','yufang-quiz-v2','jineng-quiz-share-v1','daily-language-lab-v1','xisixiang-review-v1','study-anno-yaoli','study-anno-pathology','study-anno-zhenduan','study-anno-xisixiang'];
  var TS_KEY = 'cloud-sync-ts-v1', AUTH_KEY = 'cloud-sync-auth-v1';
  function ls(k){ try{return localStorage.getItem(k)}catch(e){return null} }
  function set(k,v){ try{localStorage.setItem(k,v)}catch(e){} }
  function tsMap(){ try{return JSON.parse(ls(TS_KEY)||'{}')}catch(e){return{}} }
  function auth(){ try{return JSON.parse(ls(AUTH_KEY)||'null')}catch(e){return null} }
  var lastHash = '', pillEl = null, syncing = false;
  // 用整段内容的 FNV-1a 指纹判断是否真的变了。以前只看「长度 + 前 64 字」，
  // 同一个题改选/同长度改动可能看不出来，云端就收不到这次变化。
  function sig(s){
    s = String(s == null ? '' : s);
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return s.length + ':' + (h >>> 0).toString(36);
  }
  function snapshot(){
    var t = tsMap(), out = {}, changed = false;
    KEYS.forEach(function(k){
      var v = ls(k); if (v == null) return;
      var h = sig(v);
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
        t[k] = {h: sig(keys[k].v), ts: keys[k].ts};
        dirty = true;
      }
    });
    set(TS_KEY, JSON.stringify(t));
    return dirty;
  }
  function setPill(state){
    if (!pillEl) return;
    var a = auth();
    var dot = pillEl.querySelector('.cs-dot'), txt = pillEl.querySelector('.cs-txt');
    if (!a){ txt.textContent = '登录同步进度'; dot.className = 'cs-dot'; return; }
    txt.textContent = a.name + (state === 'syncing' ? ' · 同步中…' : state === 'error' ? ' · 同步失败' : ' · 已同步');
    dot.className = 'cs-dot ' + (state === 'syncing' ? 'busy' : state === 'error' ? 'err' : 'ok');
  }
  function sync(reloadIfChanged){
    var a = auth(); if (!a || syncing) return Promise.resolve(false);
    syncing = true; setPill('syncing');
    return fetch('/api/sync', {method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+a.token},
      body: JSON.stringify({keys: snapshot()})})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        syncing = false;
        if (!d){ setPill('error'); return false; }
        var changed = applyRemote(d.keys);
        lastHash = sig(JSON.stringify(snapshot()));
        setPill('ok');
        if (changed && reloadIfChanged) location.reload();
        return true;
      }).catch(function(){ syncing = false; setPill('error'); return false; });
  }
  var CSS = ''
  + '.cs-pill{position:fixed;right:14px;bottom:84px;z-index:9998;display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;border:1px solid #e3dccd;background:rgba(255,253,250,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#21242c;font:600 13px/1 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 8px 24px -8px rgba(64,44,28,.35);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .18s}'
  + '.cs-pill:active{transform:scale(.96)}'
  + '.cs-dot{width:8px;height:8px;border-radius:50%;background:#c9c0ab;flex:none}'
  + '.cs-dot.ok{background:#2e9e6b}.cs-dot.err{background:#c0392b}'
  + '.cs-dot.busy{background:#d99a2b;animation:csPulse 1s infinite}'
  + '@keyframes csPulse{50%{opacity:.35}}'
  + '.cs-mask{position:fixed;inset:0;z-index:9999;background:rgba(27,30,37,.48);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .22s}'
  + '.cs-mask.show{opacity:1}'
  + '@media(min-width:560px){.cs-mask{align-items:center;padding:20px}}'
  + '.cs-card{width:100%;max-width:400px;background:#fffdfa;color:#21242c;border-radius:24px 24px 0 0;padding:26px 26px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -12px 48px rgba(0,0,0,.25);transform:translateY(28px);transition:transform .28s cubic-bezier(.16,1,.3,1);font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-height:92vh;overflow:auto}'
  + '@media(min-width:560px){.cs-card{border-radius:24px;padding-bottom:26px}}'
  + '.cs-mask.show .cs-card{transform:none}'
  + '.cs-head{display:flex;align-items:flex-start;justify-content:space-between}'
  + '.cs-mark{width:46px;height:46px;border-radius:14px;background:#1b1e25;color:#f2e9d8;display:flex;align-items:center;justify-content:center;font:700 24px Georgia,"Songti SC",serif}'
  + '.cs-x{width:32px;height:32px;border-radius:50%;border:none;background:#f0e9db;color:#6d6960;font-size:16px;cursor:pointer;line-height:1}'
  + '.cs-title{font:700 22px Georgia,"Songti SC",serif;margin:14px 0 4px}'
  + '.cs-sub{font-size:13px;color:#6d6960;line-height:1.6;margin:0 0 18px}'
  + '.cs-tabs{display:flex;background:#f0e9db;border-radius:999px;padding:4px;margin-bottom:18px}'
  + '.cs-tab{flex:1;border:none;background:none;padding:9px;border-radius:999px;font:600 14px inherit;color:#6d6960;cursor:pointer;transition:all .2s}'
  + '.cs-tab.on{background:#fffdfa;color:#21242c;box-shadow:0 2px 8px rgba(64,44,28,.15)}'
  + '.cs-field{margin-bottom:13px}'
  + '.cs-field label{display:block;font-size:12px;font-weight:700;letter-spacing:.6px;color:#6d6960;margin-bottom:6px}'
  + '.cs-inwrap{position:relative}'
  + '.cs-input{width:100%;box-sizing:border-box;padding:13px 44px 13px 15px;border:1.5px solid #e3dccd;border-radius:14px;background:#f8f3ec;font-size:16px;color:#21242c;outline:none;transition:border-color .18s,background .18s}'
  + '.cs-input:focus{border-color:#8b2f3f;background:#fffdfa}'
  + '.cs-input.bad{border-color:#c0392b}'
  + '.cs-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:none;background:none;color:#6d6960;font-size:12px;font-weight:600;padding:8px;cursor:pointer}'
  + '.cs-err{display:none;background:#fbeae8;color:#a93226;border-radius:12px;padding:10px 13px;font-size:13px;line-height:1.55;margin-bottom:13px}'
  + '.cs-err.show{display:block;animation:csShake .3s}'
  + '@keyframes csShake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}'
  + '.cs-btn{width:100%;padding:14px;border:none;border-radius:14px;background:#8b2f3f;color:#fff;font:700 16px inherit;cursor:pointer;transition:opacity .18s,transform .18s}'
  + '.cs-btn:active{transform:scale(.985)}.cs-btn:disabled{opacity:.55}'
  + '.cs-btn.danger{background:none;color:#c0392b;margin-top:6px;font-size:14px}'
  + '.cs-note{font-size:12px;color:#a39d91;text-align:center;line-height:1.7;margin:14px 0 0}'
  + '.cs-user{display:flex;align-items:center;gap:14px;background:#f8f3ec;border:1px solid #e3dccd;border-radius:16px;padding:15px;margin-bottom:16px}'
  + '.cs-ava{width:48px;height:48px;border-radius:50%;background:#8b2f3f;color:#fff;display:flex;align-items:center;justify-content:center;font:700 20px Georgia,serif;flex:none}'
  + '.cs-uname{font-weight:700;font-size:16px}.cs-ustat{font-size:12.5px;color:#6d6960;margin-top:2px}'
  + '@media(prefers-color-scheme:dark){.cs-pill{background:rgba(27,29,35,.92);border-color:#2e3038;color:#f0ebe1}.cs-card{background:#1b1d23;color:#f0ebe1}.cs-x{background:#282a31;color:#a39d91}.cs-sub,.cs-field label,.cs-ustat{color:#a39d91}.cs-tabs{background:#282a31}.cs-tab{color:#a39d91}.cs-tab.on{background:#1b1d23;color:#f0ebe1}.cs-input{background:#22242b;border-color:#2e3038;color:#f0ebe1}.cs-input:focus{background:#1b1d23;border-color:#c96a7c}.cs-eye{color:#a39d91}.cs-err{background:#3a2326;color:#f0a49c}.cs-btn{background:#a83a4e}.cs-user{background:#22242b;border-color:#2e3038}.cs-note{color:#6d6960}}'
  + 'html[data-theme="dark"] .cs-card{background:#1b1d23;color:#f0ebe1}html[data-theme="dark"] .cs-input{background:#22242b;border-color:#2e3038;color:#f0ebe1}html[data-theme="dark"] .cs-tabs{background:#282a31}html[data-theme="dark"] .cs-tab.on{background:#1b1d23;color:#f0ebe1}html[data-theme="dark"] .cs-user{background:#22242b;border-color:#2e3038}html[data-theme="dark"] .cs-sub{color:#a39d91}html[data-theme="dark"] .cs-pill{background:rgba(27,29,35,.92);border-color:#2e3038;color:#f0ebe1}'
  + '@media(prefers-reduced-motion:reduce){.cs-card,.cs-mask,.cs-pill{transition:none}.cs-err.show{animation:none}}';
  function injectCSS(){
    if (document.getElementById('cs-style')) return;
    var s = document.createElement('style'); s.id = 'cs-style'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  var maskEl = null;
  function closeModal(){
    if (!maskEl) return;
    var m = maskEl; maskEl = null;
    m.classList.remove('show');
    setTimeout(function(){ m.remove(); }, 240);
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e){ if (e.key === 'Escape') closeModal(); }
  function openModal(html){
    closeModal(); injectCSS();
    maskEl = document.createElement('div');
    maskEl.className = 'cs-mask';
    maskEl.innerHTML = '<div class="cs-card" role="dialog" aria-modal="true">' + html + '</div>';
    maskEl.addEventListener('click', function(e){ if (e.target === maskEl) closeModal(); });
    document.body.appendChild(maskEl);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (maskEl) maskEl.classList.add('show'); }); });
    var x = maskEl.querySelector('.cs-x'); if (x) x.onclick = closeModal;
    return maskEl;
  }
  function head(title, sub){
    return '<div class="cs-head"><div class="cs-mark">学</div><button class="cs-x" aria-label="关闭">✕</button></div>'
      + '<div class="cs-title">' + title + '</div><p class="cs-sub">' + sub + '</p>';
  }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function authModal(mode){
    mode = mode || 'login';
    var m = openModal(
      head(mode === 'login' ? '登录学习站' : '注册账号', '登录后各门课的刷题进度自动同步，换手机、换电脑接着刷。')
      + '<div class="cs-tabs"><button class="cs-tab' + (mode==='login'?' on':'') + '" data-m="login">登录</button>'
      + '<button class="cs-tab' + (mode==='register'?' on':'') + '" data-m="register">注册</button></div>'
      + '<div class="cs-err"></div>'
      + '<div class="cs-field"><label>用户名</label><div class="cs-inwrap"><input class="cs-input" id="cs-name" autocomplete="username" placeholder="2–20 个字，起个好记的" maxlength="20"></div></div>'
      + '<div class="cs-field"><label>密码</label><div class="cs-inwrap"><input class="cs-input" id="cs-pw" type="password" autocomplete="' + (mode==='login'?'current-password':'new-password') + '" placeholder="至少 6 位"><button class="cs-eye" type="button">显示</button></div></div>'
      + (mode === 'register' ? '<div class="cs-field"><label>再输一次密码</label><div class="cs-inwrap"><input class="cs-input" id="cs-pw2" type="password" autocomplete="new-password" placeholder="确认密码"></div></div>' : '')
      + '<button class="cs-btn" id="cs-go">' + (mode==='login' ? '登录并同步' : '注册并同步') + '</button>'
      + '<p class="cs-note">' + (mode==='register' ? '⚠️ 记住你的用户名和密码，没有找回功能——忘了就找不回进度了。' : '还没有账号？点上面「注册」，十秒搞定。用户名和密码没有找回，记好它们。') + '</p>'
    );
    var nameI = m.querySelector('#cs-name'), pwI = m.querySelector('#cs-pw'),
        pw2I = m.querySelector('#cs-pw2'), err = m.querySelector('.cs-err'), go = m.querySelector('#cs-go');
    m.querySelectorAll('.cs-tab').forEach(function(t){ t.onclick = function(){ if (t.dataset.m !== mode) authModal(t.dataset.m); }; });
    var eye = m.querySelector('.cs-eye');
    eye.onclick = function(){ pwI.type = pwI.type === 'password' ? 'text' : 'password'; eye.textContent = pwI.type === 'password' ? '显示' : '隐藏'; pwI.focus(); };
    function fail(msg, input){
      err.textContent = msg; err.classList.remove('show'); void err.offsetWidth; err.classList.add('show');
      [nameI, pwI, pw2I].forEach(function(i){ if (i) i.classList.remove('bad'); });
      if (input){ input.classList.add('bad'); input.focus(); }
    }
    function submit(){
      var name = nameI.value.trim(), pw = pwI.value;
      if (name.length < 2) return fail('用户名至少 2 个字。', nameI);
      if (pw.length < 6) return fail('密码至少 6 位。', pwI);
      if (mode === 'register' && pw2I.value !== pw) return fail('两次密码不一样，再对一下。', pw2I);
      go.disabled = true; go.textContent = mode === 'login' ? '登录中…' : '注册中…'; err.classList.remove('show');
      fetch('/api/' + mode, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({name:name, pw:pw})})
        .then(function(r){ return r.json().then(function(d){ return {ok:r.ok, d:d}; }); })
        .then(function(res){
          if (!res.ok){
            go.disabled = false; go.textContent = mode === 'login' ? '登录并同步' : '注册并同步';
            if (mode === 'login' && res.d.error && res.d.error.indexOf('不对') >= 0)
              return fail('用户名或密码不对。没注册过的话，点上面「注册」。', pwI);
            return fail(res.d.error || '失败了，再试一次。');
          }
          set(AUTH_KEY, JSON.stringify({token:res.d.token, name:res.d.name}));
          go.textContent = '✓ 成功，同步进度中…';
          setPill('syncing');
          sync(true).then(function(){ setPill('ok'); closeModal(); });
        })
        .catch(function(){
          go.disabled = false; go.textContent = mode === 'login' ? '登录并同步' : '注册并同步';
          fail('连不上服务器，检查一下网络再试。');
        });
    }
    go.onclick = submit;
    [nameI, pwI, pw2I].forEach(function(i){ if (i) i.addEventListener('keydown', function(e){ if (e.key === 'Enter') submit(); }); });
    setTimeout(function(){ nameI.focus(); }, 300);
  }
  function userModal(){
    var a = auth(); if (!a) return authModal('login');
    var m = openModal(
      head('进度云同步', '各门课进度已绑定这个账号，自动同步。')
      + '<div class="cs-user"><div class="cs-ava">' + esc(a.name.slice(0,1).toUpperCase()) + '</div>'
      + '<div><div class="cs-uname">' + esc(a.name) + '</div><div class="cs-ustat" id="cs-stat">● 已登录 · 进度自动同步</div></div></div>'
      + '<button class="cs-btn" id="cs-now">立即同步</button>'
      + '<button class="cs-btn danger" id="cs-out">退出登录</button>'
      + '<p class="cs-note">退出后本地进度保留，重新登录同一账号即可恢复同步。</p>'
    );
    var now = m.querySelector('#cs-now'), stat = m.querySelector('#cs-stat');
    now.onclick = function(){
      now.disabled = true; now.textContent = '同步中…';
      sync(true).then(function(ok){
        now.disabled = false; now.textContent = '立即同步';
        stat.textContent = ok ? '● 刚刚同步完成' : '● 同步失败，检查网络';
      });
    };
    m.querySelector('#cs-out').onclick = function(){
      try { fetch('/api/logout', {method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+a.token}, body:'{}'}).catch(function(){}); } catch(e){}
      localStorage.removeItem(AUTH_KEY); setPill(); closeModal();
    };
  }
  function pill(){
    injectCSS();
    pillEl = document.createElement('button');
    pillEl.className = 'cs-pill'; pillEl.id = 'cloud-sync-pill';
    pillEl.innerHTML = '<span class="cs-dot"></span><span class="cs-txt"></span>';
    pillEl.onclick = function(){ auth() ? userModal() : authModal('login'); };
    (document.getElementById('hub-account') || (window.StudyRoom && document.querySelector('.topbar-inner')) || document.body).appendChild(pillEl);
    setPill(auth() ? 'ok' : '');
    return pillEl;
  }
  fetch('/api/health').then(function(r){
    if (!r.ok) return;
    pill();
    if (auth()) sync(true);
    setInterval(function(){
      if (!auth()) return;
      var h = sig(JSON.stringify(snapshot()));
      if (h !== lastHash) sync(false);
    }, 5000);
    document.addEventListener('visibilitychange', function(){ if (document.hidden) sync(false); });
  }).catch(function(){});
})();
