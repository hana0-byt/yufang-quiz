/* Daily Language Lab · 日常语言成长中心
   纯静态：进度/收藏/记录存本机 localStorage（key: daily-language-lab-v1）。
   AI 情景对话不在网站内（在 Muse 空间里做），本站只做课程/练习/收藏/记录/朗读。 */
(function () {
  'use strict';
  var KEY = 'daily-language-lab-v1';
  var EN = window.EN_LESSONS || [], JP = window.JP_LESSONS || [], ZH = window.ZH_TRAININGS || [];
  var KANA = window.KANA || { rows: [] }, KANA_NOTES = window.KANA_NOTES || [];
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var toastTimer = null, tickTimer = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200); }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dayOffset(n) { var d = new Date(); d.setDate(d.getDate() + n); return todayStr(d); }

  var state = load();
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || '{}');
      return {
        done: s.done || {},            // lessonId -> ts
        favs: s.favs || [],            // {id,text,zh,lang,from}
        records: s.records || [],      // {ts,type,title,score,detail}
        days: s.days || {},            // 'YYYY-MM-DD' -> 活动次数
        recent: s.recent || [],        // lessonId 最近优先
        drafts: s.drafts || {},        // zh topic key -> text
        quizBest: s.quizBest || {},    // lessonId -> best score/total
        taskDone: s.taskDone || {}     // 'YYYY-MM-DD' -> [taskKey]
      };
    } catch (e) { return { done: {}, favs: [], records: [], days: {}, recent: [], drafts: {}, quizBest: {}, taskDone: {} }; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('本机存储已满，记录可能没存上'); } }
  function touchDay() { var t = todayStr(); state.days[t] = (state.days[t] || 0) + 1; }
  function streak() {
    var n = 0, i = state.days[todayStr()] ? 0 : 1;
    while (state.days[dayOffset(-i)]) { n++; i++; }
    return n;
  }
  function addRecord(type, title, score, detail) {
    state.records.unshift({ ts: Date.now(), type: type, title: title, score: score || '', detail: detail || '' });
    state.records = state.records.slice(0, 200);
    touchDay(); save();
  }

  /* ---------- 朗读 / 语音输入（浏览器自带，能力因浏览器而异） ---------- */
  function speak(text, lang) {
    if (!('speechSynthesis' in window)) { toast('这个浏览器不支持朗读'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'jp' ? 'ja-JP' : lang === 'zh' ? 'zh-CN' : 'en-US';
    u.rate = lang === 'en' ? 0.92 : 0.88;
    var vs = speechSynthesis.getVoices().filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(u.lang.slice(0, 2)) === 0; });
    if (vs.length) u.voice = vs[0];
    speechSynthesis.speak(u);
  }
  function speakBtn(text, lang) {
    return '<button class="speak" data-speak="' + esc(text) + '" data-lang="' + lang + '" title="朗读" aria-label="朗读">♪</button>';
  }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  /* ---------- 通用小组件 ---------- */
  function progressOf(list) {
    var done = list.filter(function (l) { return state.done[l.id]; }).length;
    return { done: done, total: list.length, pct: list.length ? Math.round(done / list.length * 100) : 0 };
  }
  function favId(text) { return 'f-' + text.split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) >>> 0; }, 7).toString(36); }
  function isFav(text) { var id = favId(text); return state.favs.some(function (f) { return f.id === id; }); }
  function favBtn(text, zh, lang, from) {
    return '<button class="icon-btn' + (isFav(text) ? ' faved' : '') + '" data-fav="' + esc(text) + '" data-fav-zh="' + esc(zh || '') + '" data-fav-lang="' + lang + '" data-fav-from="' + esc(from || '') + '" title="收藏这句" aria-label="收藏">★</button>';
  }
  function lessonById(id) {
    return EN.concat(JP).filter(function (l) { return l.id === id; })[0] || null;
  }
  function langOf(id) { return id.indexOf('en-') === 0 ? 'en' : id.indexOf('jp-') === 0 ? 'jp' : 'zh'; }
  function langName(l) { return l === 'en' ? '英语' : l === 'jp' ? '日语' : '中文表达'; }

  function todayTasks() {
    var seed = todayStr().split('').reduce(function (a, c) { return a + c.charCodeAt(0); }, 0);
    function pick(list) {
      var undone = list.filter(function (l) { return !state.done[l.id]; });
      var pool = undone.length ? undone : list;
      return pool[seed % pool.length];
    }
    var en = pick(EN), jp = pick(JP);
    var zhCat = ZH[seed % ZH.length];
    var zhTopic = zhCat ? zhCat.topics[seed % zhCat.topics.length] : null;
    return [
      { key: 'en', lang: 'en', title: '英语场景 · ' + (en ? en.title : ''), sub: en ? en.cat + ' · 约 ' + en.mins + ' 分钟，学完做练习题' : '', href: en ? '#/lesson/' + en.id : '#/en', auto: en && state.done[en.id] && todayStr(new Date(state.done[en.id])) === todayStr() },
      { key: 'jp', lang: 'jp', title: '日语一课 · ' + (jp ? jp.title : ''), sub: jp ? jp.cat + ' · 约 ' + jp.mins + ' 分钟，跟读例句' : '', href: jp ? '#/lesson/' + jp.id : '#/jp', auto: jp && state.done[jp.id] && todayStr(new Date(state.done[jp.id])) === todayStr() },
      { key: 'zh', lang: 'zh', title: '中文表达 · ' + (zhTopic ? zhTopic.t : ''), sub: zhCat ? zhCat.title + ' · 写或说 1 分钟，再对照示范' : '', href: zhCat ? '#/train/' + zhCat.id : '#/zh', auto: false }
    ];
  }
  function taskIsDone(t) {
    var manual = (state.taskDone[todayStr()] || []).indexOf(t.key) >= 0;
    return manual || !!t.auto;
  }

  /* ---------- 首页 ---------- */
  function viewHome() {
    var pe = progressOf(EN), pj = progressOf(JP);
    var zhDone = state.records.filter(function (r) { return r.type === 'zh'; }).length;
    var tasks = todayTasks();
    var tasksDone = tasks.filter(taskIsDone).length;
    var recent = state.recent.map(lessonById).filter(Boolean).slice(0, 4);
    var last7 = [6, 5, 4, 3, 2, 1, 0].map(function (n) { return { d: dayOffset(-n), c: state.days[dayOffset(-n)] || 0 }; });
    var maxC = Math.max.apply(null, last7.map(function (x) { return x.c; }).concat([1]));

    var html = '<section class="hero fade-in"><div class="eyebrow">DAILY LANGUAGE LAB</div>' +
      '<h1>日常语言</h1>' +
      '<p>英语情景会话、日语入门与中文表达。</p>' +
      '<div class="hero-stats">' +
      '<div class="stat"><b>' + streak() + ' 天</b><span>连续学习</span></div>' +
      '<div class="stat"><b>' + tasksDone + ' / 3</b><span>今日任务</span></div>' +
      '<div class="stat"><b>' + state.favs.length + ' 句</b><span>我的收藏</span></div>' +
      '<div class="stat"><b>' + state.records.length + ' 次</b><span>练习记录</span></div>' +
      '</div></section>';

    html += '<section class="section"><div class="section-head"><div><div class="eyebrow">TODAY</div><h2>今日学习任务</h2></div><p>不用一次做完<br>做完一项勾一项</p></div>' +
      '<div class="card">' + tasks.map(function (t) {
        var done = taskIsDone(t);
        return '<div class="task' + (done ? ' done' : '') + '">' +
          '<button class="task-check" data-task="' + t.key + '" aria-label="标记完成">' + (done ? '✓' : '') + '</button>' +
          '<div class="task-body"><span class="tag ' + t.lang + '">' + langName(t.lang) + '</span>' +
          '<div class="task-title">' + esc(t.title) + '</div><div class="task-sub">' + esc(t.sub) + '</div></div>' +
          '<a class="btn small ghost" href="' + t.href + '">去学</a></div>';
      }).join('') + '</div></section>';

    html += '<section class="section"><div class="section-head"><div><div class="eyebrow">THREE TRACKS</div><h2>语言课程</h2></div></div><div class="grid">' +
      langCard('en', 'EN', 'ENGLISH', '英语 · 生活场景', '点咖啡、问路、课堂提问、表达观点——8 个真实场景，学完就能用。', pe, '已学 ' + pe.done + ' / ' + pe.total + ' 课') +
      langCard('jp', 'あ', '日本語', '日语 · 从零开始', '五十音起步，问候、便利店、餐厅、交通，循序渐进为旅行和交流打底。', pj, '已学 ' + pj.done + ' / ' + pj.total + ' 课') +
      '<a class="card hoverable lang-card zh" href="#/zh"><div class="lang-mark">中</div><div class="lang-kicker">CHINESE COMMUNICATION</div><h3>中文表达训练</h3><p class="desc">接话、叙事、观点、即兴、演讲——7 类训练，话题 + 作答 + 自评 + 示范对照。</p>' +
      '<div class="bar"><i style="width:' + Math.min(100, zhDone * 10) + '%"></i></div><div class="bar-text"><span>已训练 ' + zhDone + ' 次</span><span>' + ZH.length + ' 类 · ' + ZH.reduce(function (a, c) { return a + c.topics.length; }, 0) + ' 个话题</span></div></a>' +
      '</div></section>';

    if (recent.length) {
      html += '<section class="section"><div class="section-head"><div><div class="eyebrow">RECENT</div><h2>最近学习的场景</h2></div></div>' +
        recent.map(function (l) { return lessonRow(l); }).join('') + '</section>';
    }

    html += '<section class="section"><div class="grid-2">' +
      '<div class="card"><div class="eyebrow">LAST 7 DAYS</div><h3 class="serif" style="font-size:20px;margin:4px 0 6px">每日学习记录</h3>' +
      '<div class="week">' + last7.map(function (x, i) {
        var label = ['日', '一', '二', '三', '四', '五', '六'][new Date(x.d + 'T12:00:00').getDay()];
        return '<div class="day' + (i === 6 ? ' today' : '') + '"><div class="dn">' + (x.c || '') + '</div><div class="col" style="height:' + Math.max(4, Math.round(x.c / maxC * 64)) + 'px"></div><div class="dl">周' + label + '</div></div>';
      }).join('') + '</div><p style="font-size:13px;color:var(--muted);margin-top:10px">完成课程、练习或表达训练都会记在这里。<a href="#/records" style="font-weight:700">看全部记录 →</a></p></div>' +
      '<div class="card"><div class="eyebrow">AI PRACTICE</div><h3 class="serif" style="font-size:20px;margin:4px 0 6px">AI 对话练习</h3>' +
      '<p style="font-size:14.5px;color:var(--muted)">情景角色扮演（咖啡店点单、便利店购物、同学聊天）和中文表达的 AI 点评，放在 <b style="color:var(--ink)">Muse 空间</b>里做——那里能真多轮对话、逐句反馈。这个网站负责课程、练习、收藏和记录，先把场景里的句子学熟，再去空间里实战。</p>' +
      '<p style="margin-top:14px"><a class="btn small ghost" href="#/favorites">我的收藏（' + state.favs.length + '）</a></p></div>' +
      '</div></section>';
    return html;
  }
  function langCard(lang, mark, kicker, title, desc, p, barText) {
    return '<a class="card hoverable lang-card ' + lang + '" href="#/' + lang + '"><div class="lang-mark">' + mark + '</div>' +
      '<div class="lang-kicker">' + kicker + '</div><h3>' + title + '</h3><p class="desc">' + desc + '</p>' +
      '<div class="bar"><i style="width:' + p.pct + '%"></i></div><div class="bar-text"><span>' + barText + '</span><span>' + p.pct + '%</span></div></a>';
  }
  function lessonRow(l) {
    var lang = langOf(l.id);
    return '<a class="lesson-row" href="#/lesson/' + l.id + '">' +
      '<span class="lesson-no ' + lang + '">' + (lang === 'en' ? 'EN' : 'あ') + '</span>' +
      '<span class="lesson-body"><h3>' + esc(l.title) + '</h3><p>' + esc(l.cat) + ' · ' + esc(l.subtitle || '') + ' · 约 ' + l.mins + ' 分钟</p></span>' +
      (state.done[l.id] ? '<span class="done-badge">已学完</span>' : '<span class="todo-badge">未学</span>') + '</a>';
  }

  /* ---------- 板块列表 ---------- */
  function viewLangList(lang) {
    var list = lang === 'en' ? EN : JP;
    var p = progressOf(list);
    var head = lang === 'en'
      ? { k: 'ENGLISH · 生活场景', t: '英语：先能用，再说好', d: '8 个生活场景，每课都有高频词、常用句、自然口语、易错点、情景对话和练习题。点 ♪ 可以听朗读（浏览器自带语音），好句子点 ★ 收藏。' }
      : { k: '日本語 · 从零开始', t: '日语：从五十音到能旅行', d: '按顺序学：先认假名，再问候、自我介绍，然后进便利店、餐厅和车站。每句都有假名、罗马音和中文，点 ♪ 跟读。' };
    var html = '<section class="hero fade-in"><div class="eyebrow">' + head.k + '</div><h1>' + head.t + '</h1><p>' + head.d + '</p>' +
      '<div class="hero-stats"><div class="stat"><b>' + p.done + ' / ' + p.total + '</b><span>已学课程</span></div>' +
      '<div class="stat"><b>' + p.pct + '%</b><span>完成进度</span></div></div></section>' +
      '<section class="section">' + list.map(lessonRow).join('') + '</section>';
    return html;
  }
  function viewZhList() {
    var html = '<section class="hero fade-in"><div class="eyebrow">CHINESE COMMUNICATION</div><h1>中文表达：说得清楚，也说得自然</h1>' +
      '<p>不是学语文知识，是练真实生活里的表达：接话不冷场、叙事有条理、观点站得住。每类都有话题库、作答区、自评量表和优化示范。AI 点评在 Muse 空间里做，这里先自己练、自己评。</p></section>' +
      '<section class="section">' + ZH.map(function (c) {
        var n = state.records.filter(function (r) { return r.type === 'zh' && r.title.indexOf(c.title) === 0; }).length;
        return '<a class="lesson-row" href="#/train/' + c.id + '"><span class="lesson-no zh">中</span>' +
          '<span class="lesson-body"><h3>' + esc(c.title) + '</h3><p>' + esc(c.desc) + '</p></span>' +
          (n ? '<span class="done-badge">练过 ' + n + ' 次</span>' : '<span class="todo-badge">' + c.topics.length + ' 个话题</span>') + '</a>';
      }).join('') + '</section>';
    return html;
  }

  /* ---------- 课程详情 ---------- */
  function viewLesson(id) {
    var l = lessonById(id);
    if (!l) return '<div class="empty">没找到这一课。<a href="#/home" style="font-weight:700">回首页</a></div>';
    var lang = langOf(id);
    state.recent = [id].concat(state.recent.filter(function (x) { return x !== id; })).slice(0, 8);
    save();
    var html = '<div class="crumb fade-in"><a href="#/' + lang + '">' + langName(lang) + '</a> / ' + esc(l.cat) + '</div>' +
      '<section class="lesson-hero"><span class="tag ' + lang + '">' + esc(l.cat) + '</span>' +
      '<h1>' + esc(l.title) + '</h1><p class="sub">' + esc(l.subtitle || '') + ' · 约 ' + l.mins + ' 分钟' + (state.done[id] ? ' · <b style="color:var(--ok)">已学完</b>' : '') + '</p>' +
      '<div class="card" style="margin-top:16px"><p style="font-size:15px">' + esc(l.intro) + '</p></div></section>';

    if (l.type === 'kana') html += kanaBlock();

    if (l.words && l.words.length) {
      html += '<section class="block"><h2>高频词</h2><p class="hint">先认这些，场景里反复出现。点 ♪ 听发音。</p><div class="word-grid">' +
        l.words.map(function (w) {
          if (lang === 'jp') return '<div class="word"><div class="w">' + esc(w[0]) + speakBtn(w[0], 'jp') + '</div><div class="m">' + esc(w[1]) + ' · ' + esc(w[2]) + '</div><div class="ex">' + esc(w[3]) + '</div></div>';
          return '<div class="word"><div class="w">' + esc(w[0]) + speakBtn(w[0], 'en') + '</div><div class="m">' + esc(w[1]) + '</div><div class="ex">' + esc(w[2]) + '</div></div>';
        }).join('') + '</div></section>';
    }
    if (l.phrases && l.phrases.length) {
      html += '<section class="block"><h2>常用短语</h2><p class="hint">整块记住，聊天时直接往外拿。</p><div class="sent-list">' +
        l.phrases.map(function (s) {
          return '<div class="sent"><div class="sent-body"><div class="t">' + esc(s[0]) + '</div><div class="z">' + esc(s[1]) + '</div>' +
            (s[2] ? '<div class="when">什么时候用：' + esc(s[2]) + '</div>' : '') + '</div>' +
            speakBtn(s[0], lang) + favBtn(s[0], s[1], lang, l.title) + '</div>';
        }).join('') + '</div></section>';
    }
    if (l.sentences && l.sentences.length) {
      html += '<section class="block"><h2>常用句</h2><p class="hint">跟读两遍，再遮住中文自己说一遍。好句点 ★ 收藏。</p><div class="sent-list">' +
        l.sentences.map(function (s) {
          if (lang === 'jp') return '<div class="sent"><div class="sent-body"><div class="t">' + esc(s[0]) + '</div><div class="kana">' + esc(s[1]) + '</div><div class="romaji">' + esc(s[2]) + '</div><div class="z">' + esc(s[3]) + '</div></div>' + speakBtn(s[0], 'jp') + favBtn(s[0], s[3], 'jp', l.title) + '</div>';
          return '<div class="sent"><div class="sent-body"><div class="t">' + esc(s[0]) + '</div><div class="z">' + esc(s[1]) + '</div></div>' + speakBtn(s[0], 'en') + favBtn(s[0], s[1], 'en', l.title) + '</div>';
        }).join('') + '</div></section>';
    }
    if (l.natural && l.natural.length) {
      html += '<section class="block"><h2>说得更自然</h2><p class="hint">课本说法没错，但日常里大家更常这样说。</p>' +
        l.natural.map(function (n) {
          return '<div class="pair"><div class="lbl">生硬</div><div class="bad-line">' + esc(n[0]) + '</div>' +
            '<div class="lbl" style="margin-top:8px">自然口语</div><div class="good-line">' + esc(n[1]) + ' ' + speakBtn(n[1], 'en') + '</div>' +
            '<div class="why">' + esc(n[2]) + '</div></div>';
        }).join('') + '</section>';
    }
    if (l.mistakes && l.mistakes.length) {
      html += '<section class="block"><h2>常见错误</h2><p class="hint">中国学生最容易踩的坑，先看一遍再开口。</p>' +
        l.mistakes.map(function (m) {
          return '<div class="pair"><div class="lbl">✗ 这样说不对</div><div class="bad-line">' + esc(m[0]) + '</div>' +
            '<div class="lbl" style="margin-top:8px">✓ 应该这样</div><div class="good-line">' + esc(m[1]) + '</div>' +
            '<div class="why">' + esc(m[2]) + '</div></div>';
        }).join('') + '</section>';
    }
    if (l.grammar && l.grammar.length) {
      html += '<section class="block"><h2>语法点</h2><p class="hint">这一课只抓这几个，理解了再往下走。</p>' +
        l.grammar.map(function (g) {
          return '<div class="pair"><div class="good-line" style="color:var(--jp)">' + esc(g[0]) + '</div>' +
            '<div class="why" style="font-size:14.5px;color:var(--ink)">' + esc(g[1]) + '</div>' +
            '<div class="why">例：' + esc(g[2]) + '</div></div>';
        }).join('') + '</section>';
    }
    if (l.dialogue && l.dialogue.length) {
      html += '<section class="block"><h2>情景对话</h2><p class="hint">先听一遍，再自己分角色读。真人式多轮练习去 Muse 空间。</p><div class="dialogue">' +
        l.dialogue.map(function (t) {
          if (lang === 'jp') return '<div class="turn"><div class="who">' + esc(t[0]) + '</div><div class="line"><div class="t">' + esc(t[1]) + ' ' + speakBtn(t[1], 'jp') + '</div><div class="z">' + esc(t[2]) + ' · ' + esc(t[4]) + '</div></div></div>';
          return '<div class="turn"><div class="who">' + esc(t[0]) + '</div><div class="line"><div class="t">' + esc(t[1]) + ' ' + speakBtn(t[1], 'en') + '</div><div class="z">' + esc(t[2]) + '</div></div></div>';
        }).join('') + '</div></section>';
    }
    if (l.quiz && l.quiz.length) {
      var best = state.quizBest[id];
      html += '<section class="block" id="quiz"><h2>练习题</h2><p class="hint">' + l.quiz.length + ' 道，点选项立刻判分' + (best ? ' · 历史最好 ' + best : '') + '。</p>' +
        l.quiz.map(function (q, qi) {
          return '<div class="quiz-q" data-quiz="' + qi + '"><div class="q">' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
            q.options.map(function (o, oi) { return '<button class="opt" data-opt="' + oi + '">' + 'ABCD'[oi] + '. ' + esc(o) + '</button>'; }).join('') +
            '<div class="quiz-why" hidden></div></div>';
        }).join('') +
        '<p id="quiz-score" style="font-weight:800"></p></section>';
    }
    var list = lang === 'en' ? EN : JP;
    var idx = list.indexOf(l), next = list[idx + 1];
    html += '<section class="block" style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn" data-complete="' + id + '">' + (state.done[id] ? '已学完 ✓（再点取消）' : '学完了，标记完成') + '</button>' +
      (next ? '<a class="btn ghost" href="#/lesson/' + next.id + '">下一课：' + esc(next.title) + ' →</a>' : '<a class="btn ghost" href="#/' + lang + '">回到' + langName(lang) + '列表</a>') +
      '</section>';
    return html;
  }

  function kanaBlock() {
    var html = '<section class="block"><h2>五十音表</h2><p class="hint">大字平假名（日常书写主力），小字片假名（外来词/强调），点任意一格听发音。先把平假名认全。</p>';
    KANA.rows.forEach(function (r) {
      html += '<div class="kana-row-label">' + esc(r.row) + '</div><div class="kana-grid">' +
        r.items.map(function (k) {
          return '<button class="kana-cell" data-speak="' + esc(k[0]) + '" data-lang="jp"><div class="h">' + esc(k[0]) + '</div><div class="k">' + esc(k[1]) + '</div><div class="r">' + esc(k[2]) + '</div>' + (k[3] ? '<div class="tip">' + esc(k[3]) + '</div>' : '') + '</button>';
        }).join('') + '</div>';
    });
    if (KANA_NOTES.length) {
      html += '<div class="card" style="margin-top:18px"><h3 class="serif" style="font-size:18px;margin-bottom:8px">浊音 · 拗音 · 促音 · 长音</h3>' +
        KANA_NOTES.map(function (n) {
          if (typeof n === 'string') return '<p style="font-size:14.5px;margin-bottom:6px">' + esc(n) + '</p>';
          return '<p style="font-size:14.5px;margin-bottom:6px"><b>' + esc(n.title || '') + '</b> ' + esc(n.text || '') + (n.example ? ' 例：' + esc(n.example) : '') + '</p>';
        }).join('') + '</div>';
    }
    return html + '</section>';
  }

  function bindQuiz(l) {
    var answered = {}, correct = 0;
    app.querySelectorAll('.quiz-q').forEach(function (box) {
      var qi = +box.getAttribute('data-quiz'), q = l.quiz[qi];
      box.querySelectorAll('.opt').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (answered[qi]) return;
          answered[qi] = true;
          var pick = +btn.getAttribute('data-opt');
          box.querySelectorAll('.opt').forEach(function (b, oi) {
            b.disabled = true;
            if (oi === q.answer) b.classList.add('correct');
            else if (oi === pick) b.classList.add('wrong');
          });
          var why = box.querySelector('.quiz-why');
          why.hidden = false;
          why.textContent = (pick === q.answer ? '答对了。' : '正确答案 ' + 'ABCD'[q.answer] + '。') + q.why;
          if (pick === q.answer) correct++;
          if (Object.keys(answered).length === l.quiz.length) {
            var score = correct + ' / ' + l.quiz.length;
            var el = document.getElementById('quiz-score');
            if (el) el.textContent = '本课练习得分：' + score + (correct === l.quiz.length ? '，全对。' : '，错题的解析再看一遍。');
            var prev = state.quizBest[l.id];
            if (!prev || correct > parseInt(prev, 10)) state.quizBest[l.id] = score;
            addRecord('quiz', langName(langOf(l.id)) + '练习 · ' + l.title, score, '');
            toast('练习完成：' + score);
          }
        });
      });
    });
  }

  /* ---------- 中文表达训练 ---------- */
  var RATE_DIMS = [['逻辑结构', '有没有条理、层次'], ['表达流畅', '卡顿和重复多不多'], ['用词准确', '词选得准不准'], ['语言自然', '像不像真人说话'], ['内容完整', '该说的说全没有']];
  function viewTrain(id, topicIdx) {
    var c = ZH.filter(function (x) { return x.id === id; })[0];
    if (!c) return '<div class="empty">没找到这类训练。<a href="#/zh" style="font-weight:700">回中文表达</a></div>';
    var ti = Math.min(topicIdx || 0, c.topics.length - 1);
    var topic = c.topics[ti];
    var key = c.id + '-' + ti;
    var draft = state.drafts[key] || '';
    var html = '<div class="crumb fade-in"><a href="#/zh">中文表达</a> / ' + esc(c.title) + '</div>' +
      '<section class="lesson-hero"><span class="tag zh">' + esc(c.title) + '</span><h1>' + esc(topic.t) + '</h1><p class="sub">' + esc(c.desc) + '</p></section>' +
      '<section class="block"><h2>选个话题</h2><div class="topic-chips">' +
      c.topics.map(function (t, i) { return '<a class="chip' + (i === ti ? ' active' : '') + '" href="#/train/' + c.id + '/' + i + '">' + esc(t.t) + '</a>'; }).join('') +
      '<button class="chip" id="random-topic">🎲 随机话题</button></div></section>' +
      '<section class="block"><div class="grid-2">' +
      '<div class="card"><h3 class="serif" style="font-size:18px;margin-bottom:8px">这样组织</h3><p style="font-size:14.5px;color:var(--muted);margin-bottom:10px">' + esc(topic.prompt) + '</p><ol class="outline" style="margin:0;padding-left:20px">' +
      topic.outline.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="card"><h3 class="serif" style="font-size:18px;margin-bottom:8px">' + esc(c.title) + '技巧</h3><ul class="method" style="margin:0;padding-left:18px">' +
      c.method.map(function (m) { return '<li><b>' + esc(m[0]) + '</b><span style="font-size:14px;color:var(--muted)">' + esc(m[1]) + '</span></li>'; }).join('') + '</ul></div>' +
      '</div></section>' +
      '<section class="block"><h2>你的表达</h2><p class="hint">先自己说/写完，再看示范。' + (c.id === 'zh-04' ? '即兴训练建议开 1 分钟计时。' : '可以开计时模拟真实语速。') + (SR ? '支持语音输入的浏览器可以点「语音输入」（Chrome/Edge 较稳，iOS Safari 可能没有）。' : '当前浏览器不支持语音输入，打字也一样练。') + '</p>' +
      '<textarea class="write" id="zh-write" placeholder="把你的表达写在这里，草稿会自动存本机…">' + esc(draft) + '</textarea>' +
      '<div class="write-meta"><span class="timer" id="timer">00:00</span>' +
      '<button class="btn small ghost" id="timer-btn">开始计时</button>' +
      (SR ? '<button class="btn small ghost" id="voice-btn">🎙 语音输入</button>' : '') +
      '<span id="word-count">' + draft.replace(/\s/g, '').length + ' 字</span>' +
      '<button class="btn small ghost" id="speak-mine">♪ 朗读我的表达</button></div></section>' +
      '<section class="block"><h2>自评</h2><p class="hint">对照刚才的表现诚实打分（1–5）。AI 逐句点评在 Muse 空间里做，这里先养成自检习惯。</p><div class="card">' +
      RATE_DIMS.map(function (d, di) {
        return '<div class="rate-row"><div class="dim">' + d[0] + '<small>' + d[1] + '</small></div><div class="dots" data-dim="' + di + '">' +
          [1, 2, 3, 4, 5].map(function (n) { return '<button class="dot" data-rate="' + n + '">' + n + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</div>' +
      '<p style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="save-train">保存这次训练</button>' +
      '<button class="btn ghost" id="toggle-model">看优化示范</button></p>' +
      '<div id="model-wrap" hidden style="margin-top:14px"><div class="model-box">' + esc(topic.model) + '</div>' +
      '<p style="font-size:13px;color:var(--muted);margin-top:8px">对照看看：示范的开头怎么抓人、中间怎么分层、结尾怎么收。不是背下来，是学结构。</p></div></section>';
    return html;
  }
  function bindTrain(id, topicIdx) {
    var c = ZH.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    var ti = Math.min(topicIdx || 0, c.topics.length - 1);
    var key = c.id + '-' + ti;
    var ta = document.getElementById('zh-write');
    ta.addEventListener('input', function () {
      state.drafts[key] = ta.value; save();
      document.getElementById('word-count').textContent = ta.value.replace(/\s/g, '').length + ' 字';
    });
    var sec = 0, running = false;
    var timerEl = document.getElementById('timer'), timerBtn = document.getElementById('timer-btn');
    timerBtn.addEventListener('click', function () {
      running = !running;
      timerBtn.textContent = running ? '暂停' : (sec ? '继续计时' : '开始计时');
      clearInterval(tickTimer);
      if (running) tickTimer = setInterval(function () {
        sec++;
        timerEl.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
        if (sec === 60) toast('1 分钟到了');
      }, 1000);
    });
    var voiceBtn = document.getElementById('voice-btn');
    if (voiceBtn && SR) voiceBtn.addEventListener('click', function () {
      var rec = new SR();
      rec.lang = 'zh-CN'; rec.interimResults = false;
      voiceBtn.textContent = '🎙 听着呢…说完自动停';
      rec.onresult = function (e) {
        ta.value += e.results[0][0].transcript;
        ta.dispatchEvent(new Event('input'));
      };
      rec.onend = function () { voiceBtn.textContent = '🎙 语音输入'; };
      rec.onerror = function () { voiceBtn.textContent = '🎙 语音输入'; toast('语音输入没成功，换 Chrome/Edge 试试，或直接打字'); };
      try { rec.start(); } catch (e) { toast('语音输入启动失败'); }
    });
    document.getElementById('speak-mine').addEventListener('click', function () {
      if (ta.value.trim()) speak(ta.value, 'zh'); else toast('先写点内容');
    });
    document.getElementById('random-topic').addEventListener('click', function () {
      var all = [];
      ZH.forEach(function (cat) { cat.topics.forEach(function (t, i) { all.push('#/train/' + cat.id + '/' + i); }); });
      location.hash = all[Math.floor(Math.random() * all.length)];
    });
    var rates = {};
    app.querySelectorAll('.dots').forEach(function (box) {
      box.querySelectorAll('.dot').forEach(function (dot) {
        dot.addEventListener('click', function () {
          var n = +dot.getAttribute('data-rate');
          rates[box.getAttribute('data-dim')] = n;
          box.querySelectorAll('.dot').forEach(function (d) { d.classList.toggle('on', +d.getAttribute('data-rate') <= n); });
        });
      });
    });
    document.getElementById('toggle-model').addEventListener('click', function () {
      var w = document.getElementById('model-wrap');
      w.hidden = !w.hidden;
      this.textContent = w.hidden ? '看优化示范' : '收起示范';
    });
    document.getElementById('save-train').addEventListener('click', function () {
      var vals = Object.keys(rates).map(function (k) { return rates[k]; });
      var avg = vals.length ? (vals.reduce(function (a, b) { return a + b; }, 0) / vals.length).toFixed(1) : '';
      addRecord('zh', c.title + ' · ' + c.topics[ti].t, avg ? '自评 ' + avg + ' / 5' : '', ta.value.replace(/\s/g, '').length + ' 字' + (sec ? ' · 用时 ' + sec + ' 秒' : ''));
      toast('已保存到学习记录');
    });
  }

  /* ---------- 收藏 / 记录 ---------- */
  function viewFavorites() {
    if (!state.favs.length) return '<section class="hero fade-in"><div class="eyebrow">FAVORITES</div><h1>我的收藏</h1></section><div class="empty">还没收藏句子。<br>在英语/日语课程里点句子旁边的 ★，好句就会收进这里，随时复习跟读。</div>';
    return '<section class="hero fade-in"><div class="eyebrow">FAVORITES</div><h1>我的收藏</h1><p>' + state.favs.length + ' 句。每天跟读一遍，比收藏一百句有用。</p></section>' +
      '<section class="section"><div class="card">' + state.favs.map(function (f) {
        return '<div class="fav-row"><div class="rec-body"><span class="tag ' + f.lang + '">' + langName(f.lang) + '</span> <span style="font-size:12px;color:var(--muted)">' + esc(f.from || '') + '</span>' +
          '<div class="t" style="margin-top:4px">' + esc(f.text) + '</div><div class="s">' + esc(f.zh || '') + '</div></div>' +
          speakBtn(f.text, f.lang) + '<button class="icon-btn" data-unfav="' + f.id + '" title="取消收藏">✕</button></div>';
      }).join('') + '</div></section>';
  }
  function viewRecords() {
    var last7 = [6, 5, 4, 3, 2, 1, 0].map(function (n) { return { d: dayOffset(-n), c: state.days[dayOffset(-n)] || 0 }; });
    var maxC = Math.max.apply(null, last7.map(function (x) { return x.c; }).concat([1]));
    var html = '<section class="hero fade-in"><div class="eyebrow">RECORDS</div><h1>学习记录</h1><p>连续学习 ' + streak() + ' 天 · 共 ' + state.records.length + ' 次练习。记录只存本机浏览器，换设备前记得导出备份。</p></section>' +
      '<section class="section"><div class="card"><h3 class="serif" style="font-size:18px">最近 7 天</h3><div class="week">' +
      last7.map(function (x, i) {
        var label = ['日', '一', '二', '三', '四', '五', '六'][new Date(x.d + 'T12:00:00').getDay()];
        return '<div class="day' + (i === 6 ? ' today' : '') + '"><div class="dn">' + (x.c || '') + '</div><div class="col" style="height:' + Math.max(4, Math.round(x.c / maxC * 64)) + 'px"></div><div class="dl">周' + label + '</div></div>';
      }).join('') + '</div></div></section>' +
      '<section class="section"><div class="section-head"><div><h2 style="font-size:21px">练习历史</h2></div></div>';
    if (!state.records.length) html += '<div class="empty">还没有记录。学完一课、做完练习或完成一次表达训练，就会记在这里。</div>';
    else html += '<div class="card">' + state.records.map(function (r) {
      var d = new Date(r.ts);
      var when = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      return '<div class="rec-row"><div class="rec-body"><div class="t">' + esc(r.title) + '</div><div class="s">' + when + (r.detail ? ' · ' + esc(r.detail) : '') + '</div></div>' +
        (r.score ? '<span class="done-badge">' + esc(r.score) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    html += '</section><section class="section"><div class="note"><b>数据备份：</b>进度、收藏、草稿和记录都存在这个浏览器里。清理浏览器数据会丢失，建议偶尔导出一份。' +
      '<p style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn small ghost" id="export-btn">导出备份</button>' +
      '<label class="btn small ghost" style="cursor:pointer">导入备份<input type="file" id="import-file" accept=".json" hidden></label>' +
      '<button class="btn small ghost" id="clear-btn">清空全部数据</button></p></div></section>';
    return html;
  }
  function bindRecords() {
    var ex = document.getElementById('export-btn');
    if (ex) ex.addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'daily-language-lab-backup-' + todayStr() + '.json';
      a.click(); URL.revokeObjectURL(a.href);
    });
    var im = document.getElementById('import-file');
    if (im) im.addEventListener('change', function () {
      var f = im.files[0]; if (!f) return;
      f.text().then(function (t) {
        try {
          var s = JSON.parse(t);
          if (!s || typeof s !== 'object' || !('done' in s)) throw new Error('bad');
          localStorage.setItem(KEY, JSON.stringify(s));
          state = load(); toast('导入成功'); render();
        } catch (e) { toast('这个文件不是有效的备份'); }
      });
    });
    var cl = document.getElementById('clear-btn');
    if (cl) cl.addEventListener('click', function () {
      if (confirm('确定清空语言中心的全部进度、收藏和记录？')) {
        localStorage.removeItem(KEY); state = load(); toast('已清空'); render();
      }
    });
  }

  /* ---------- 路由与全局事件 ---------- */
  function render() {
    clearInterval(tickTimer);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    var hash = location.hash || '#/home';
    var parts = hash.replace(/^#\//, '').split('/');
    var page = parts[0] || 'home';
    var html, navKey = page;
    if (page === 'home') html = viewHome();
    else if (page === 'en' || page === 'jp') html = viewLangList(page);
    else if (page === 'zh') html = viewZhList();
    else if (page === 'lesson') { html = viewLesson(parts[1]); navKey = langOf(parts[1] || ''); }
    else if (page === 'train') { html = viewTrain(parts[1], parseInt(parts[2], 10) || 0); navKey = 'zh'; }
    else if (page === 'favorites') html = viewFavorites();
    else if (page === 'records') html = viewRecords();
    else html = viewHome();
    document.body.dataset.view=page;
    app.innerHTML = html;
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === navKey); });
    window.scrollTo(0, 0);
    if (page === 'lesson') { var l = lessonById(parts[1]); if (l && l.quiz) {
      bindQuiz(l);
      if(parts[2]!=null) requestAnimationFrame(()=>app.querySelectorAll('.quiz-q')[Number(parts[2])]?.scrollIntoView({block:'center'}));
    } }
    if (page === 'train') bindTrain(parts[1], parseInt(parts[2], 10) || 0);
    if (page === 'records') bindRecords();
  }
  window.addEventListener('hashchange', render);

  document.addEventListener('click', function (e) {
    var sp = e.target.closest('[data-speak]');
    if (sp) { speak(sp.getAttribute('data-speak'), sp.getAttribute('data-lang')); return; }
    var fv = e.target.closest('[data-fav]');
    if (fv) {
      var text = fv.getAttribute('data-fav'), id = favId(text);
      if (isFav(text)) { state.favs = state.favs.filter(function (f) { return f.id !== id; }); fv.classList.remove('faved'); toast('已取消收藏'); }
      else {
        state.favs.unshift({ id: id, text: text, zh: fv.getAttribute('data-fav-zh'), lang: fv.getAttribute('data-fav-lang'), from: fv.getAttribute('data-fav-from') });
        fv.classList.add('faved'); toast('已收藏，去「收藏」里复习');
      }
      save(); return;
    }
    var uf = e.target.closest('[data-unfav]');
    if (uf) { state.favs = state.favs.filter(function (f) { return f.id !== uf.getAttribute('data-unfav'); }); save(); render(); return; }
    var tk = e.target.closest('[data-task]');
    if (tk) {
      var t = todayStr(), k = tk.getAttribute('data-task');
      state.taskDone[t] = state.taskDone[t] || [];
      var i = state.taskDone[t].indexOf(k);
      if (i >= 0) state.taskDone[t].splice(i, 1); else { state.taskDone[t].push(k); touchDay(); }
      save(); render(); return;
    }
    var cp = e.target.closest('[data-complete]');
    if (cp) {
      var lid = cp.getAttribute('data-complete'), l = lessonById(lid);
      if (state.done[lid]) { delete state.done[lid]; save(); toast('已取消完成标记'); }
      else {
        state.done[lid] = Date.now();
        addRecord('lesson', langName(langOf(lid)) + '课程 · ' + (l ? l.title : lid), '已学完', '');
        toast('学完一课，记上了');
      }
      render(); return;
    }
  });

  render();
})();
