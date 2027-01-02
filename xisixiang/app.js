/* 习思想概论 · 期末复习
 * 题库：2025-12-23 第9版（第三次更新） + 老师预测大题。
 * 进度保存在 localStorage 的 xisixiang-review-v1，已接入学习站云同步。
 */
(function () {
  'use strict';

  var DATA = window.REVIEW_DATA;
  var root = document.getElementById('app');
  if (!DATA || !root) {
    if (root) root.textContent = '题库数据加载失败，请刷新重试。';
    return;
  }

  var KEY = 'xisixiang-review-v1';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  var ICONS = {
    home: '<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M5.5 10v9.5h13V10"/>',
    practice: '<path d="M4 20h4l11-11-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    exam: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    book: '<path d="M5 4.5h11a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2V4.5Z"/><path d="M8 8.5h7M8 12h7M8 15.5h4"/>',
    wrong: '<path d="M7 3.5h10a2 2 0 0 1 2 2V20l-7-3.5L5 20V5.5a2 2 0 0 1 2-2Z"/><path d="m9.5 8.5 5 5m0-5-5 5"/>',
    data: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14 5l2-2"/><path d="M20 20v-4h-4"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>',
    download: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/><path d="M10 11v6M14 11v6"/>',
    play: '<path d="m8 5 11 7-11 7Z"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    cards: '<rect x="4" y="5" width="12" height="15" rx="2"/><path d="M8 5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2"/>',
    layer: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M8.5 15a6 6 0 1 1 7 0c-.8.6-1.1 1.3-1.1 2.2H9.6c0-.9-.3-1.6-1.1-2.2Z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'
  };
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------- data normalisation ---------- */
  var SINGLES = DATA.single.map(function (q) { return Object.assign({ type: 'single' }, q); });
  var MULTIS = DATA.multi.map(function (q) { return Object.assign({ type: 'multi' }, q); });
  var JUDGES = DATA.judge.map(function (q) { return Object.assign({ type: 'judge' }, q); });
  var OBJ_ITEMS = SINGLES.concat(MULTIS, JUDGES);
  var OBJ_BY_ID = {};
  OBJ_ITEMS.forEach(function (q) { OBJ_BY_ID[q.id] = q; });
  var XDATA = window.XISIANG_XXT || { meta: {}, sections: [], quiz: [] };
  var XXT_SECTIONS = XDATA.sections || [];
  var XXT_ITEMS = (XDATA.quiz || []).map(function (q) {
    q.xxt = true;
    q.chapterShort = q.chapterShort || q.chapter;
    if (q.options && q.options.length && typeof q.options[0] === 'object') q.options = q.options.map(function (o) { return o.text || ''; });
    return q;
  });
  var XXT_BY_ID = {};
  XXT_ITEMS.forEach(function (q) { XXT_BY_ID[q.id] = q; });
  var ALL_PRACTICE_ITEMS = OBJ_ITEMS.concat(XXT_ITEMS);
  var ALL_PRACTICE_BY_ID = Object.assign({}, OBJ_BY_ID, XXT_BY_ID);
  var SHORTS = DATA.short.map(function (q) { return Object.assign({ type: 'short' }, q); });
  var ESSAYS = DATA.essay.map(function (q) { return Object.assign({ type: 'essay' }, q); });
  var BIG_ITEMS = SHORTS.concat(ESSAYS);
  var BIG_BY_ID = {};
  BIG_ITEMS.forEach(function (q) { BIG_BY_ID[q.id] = q; });
  var PRED_SHORT = SHORTS.filter(function (q) { return q.isPredicted; }).sort(function (a, b) { return (a.predictedOrder || 99) - (b.predictedOrder || 99); });
  var PRED_ESSAY = ESSAYS.filter(function (q) { return q.isPredicted; }).sort(function (a, b) { return (a.predictedOrder || 99) - (b.predictedOrder || 99); });
  var PRED_ALL = PRED_SHORT.concat(PRED_ESSAY);
  var TYPE_META = {
    single: { label: '单选', full: '单项选择题', points: 1 },
    multi: { label: '多选', full: '多项选择题', points: 2 },
    judge: { label: '判断', full: '判断题', points: 1 },
    short: { label: '简答', full: '简答题', points: 10 },
    essay: { label: '论述', full: '论述题', points: 20 }
  };
  var EXAM_SECTIONS = [
    { type: 'single', label: '一、单项选择题', points: 1 },
    { type: 'multi', label: '二、多项选择题', points: 2 },
    { type: 'judge', label: '三、判断题', points: 1 },
    { type: 'short', label: '四、简答题', points: 10 },
    { type: 'essay', label: '五、论述题', points: 20 }
  ];
  var CHAPTERS = [];
  (function () {
    var map = {};
    OBJ_ITEMS.forEach(function (q) {
      if (!map[q.chapterNo]) {
        map[q.chapterNo] = { no: q.chapterNo, name: q.chapter, short: q.chapter.split(' ')[0], counts: { single: 0, multi: 0, judge: 0 }, total: 0 };
        CHAPTERS.push(map[q.chapterNo]);
      }
      map[q.chapterNo].counts[q.type]++;
      map[q.chapterNo].total++;
    });
    CHAPTERS.sort(function (a, b) { return (a.no < 0 ? 999 : a.no) - (b.no < 0 ? 999 : b.no); });
  })();
  function chapterShort(name) {
    var s = String(name || '');
    if (s.indexOf('时政增补') === 0) return '时政增补';
    return s.split(' ')[0];
  }

  /* ---------- persistence ---------- */
  function defaultState() {
    return { version: 1, obj: {}, xxt: {}, big: {}, examHistory: [], activeExam: null, practiceSessions: {}, practiceLast: '', settings: { autoNext: false, theme: 'auto' } };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      var p = JSON.parse(raw);
      var s = defaultState();
      if (p && typeof p === 'object') {
        s.obj = p.obj && typeof p.obj === 'object' ? p.obj : {};
        s.xxt = p.xxt && typeof p.xxt === 'object' ? p.xxt : {};
        s.big = p.big && typeof p.big === 'object' ? p.big : {};
        s.examHistory = Array.isArray(p.examHistory) ? p.examHistory : [];
        s.activeExam = p.activeExam && typeof p.activeExam === 'object' ? p.activeExam : null;
        s.practiceSessions = p.practiceSessions && typeof p.practiceSessions === 'object' ? p.practiceSessions : {};
        s.practiceLast = typeof p.practiceLast === 'string' ? p.practiceLast : '';
        s.settings = Object.assign({ autoNext: false, theme: 'auto' }, p.settings || {});
        if (['auto', 'light', 'dark'].indexOf(s.settings.theme) < 0) s.settings.theme = 'auto';
      }
      return s;
    } catch (e) { return defaultState(); }
  }
  var S = loadState();
  function saveState() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function objP(id) {
    var store = id.indexOf('xxt-') === 0 ? (S.xxt || (S.xxt = {})) : S.obj;
    if (!store[id]) store[id] = { seen: 0, correct: 0, wrong: 0, streak: 0, lastChoice: '', lastCorrect: null, resolved: false, starred: false };
    return store[id];
  }
  function bigP(id) {
    if (!S.big[id]) S.big[id] = { mastered: false, reveals: 0 };
    return S.big[id];
  }
  function recordObjective(id, chosen, correct, persist) {
    var p = objP(id);
    p.seen = (p.seen || 0) + 1;
    p.lastChoice = chosen;
    p.lastCorrect = !!correct;
    if (correct) {
      p.correct = (p.correct || 0) + 1;
      p.streak = (p.streak || 0) + 1;
      if (p.wrong > 0) p.resolved = true;
    } else {
      p.wrong = (p.wrong || 0) + 1;
      p.streak = 0;
      p.resolved = false;
    }
    if (persist !== false) saveState();
  }

  var defaultPractice = function () {
    return { type: 'single', pool: 'main', study: false, chapter: 'all', order: 'seq', wrongOnly: false, customIds: null, customTitle: '', built: false, queue: [], idx: 0, selected: [], submitted: false, correct: false, chosen: '', sessionAnswered: 0, sessionCorrect: 0 };
  };
  var ui = {
    view: 'home',
    practice: defaultPractice(),
    exam: { mode: 'setup', setupMode: 'predicted', setupDuration: 120, resultId: null },
    big: { tab: 'pred', search: '', mode: 'list', expanded: {}, cardIdx: 0, revealed: false },
    wrong: { tab: 'open', type: 'all', pool: 'all' }
  };

  function practiceKey(p) {
    if (p.customKey) return p.customKey;
    if (p.customIds) return 'custom:' + (p.customTitle || '专项重练');
    return 'p:' + (p.pool || 'main') + ':' + p.type + ':' + p.chapter + ':' + p.order + ':' + (p.wrongOnly ? 'wrong' : 'all') + (p.study ? ':study' : '');
  }
  function persistPractice() {
    var p = ui.practice;
    if (!p.built) return;
    var key = practiceKey(p);
    if (p.idx >= p.queue.length) { delete S.practiceSessions[key]; if (S.practiceLast === key) S.practiceLast = ''; saveState(); return; }
    S.practiceSessions[key] = { type: p.type, pool: p.pool || 'main', study: !!p.study, chapter: p.chapter, order: p.order, wrongOnly: !!p.wrongOnly, customIds: p.customIds ? p.customIds.slice() : null, customTitle: p.customTitle || '', customKey: p.customKey || '', queue: p.queue.slice(), idx: p.idx, selected: p.selected.slice(), submitted: !!p.submitted, correct: !!p.correct, chosen: p.chosen || '', sessionAnswered: p.sessionAnswered || 0, sessionCorrect: p.sessionCorrect || 0, updatedAt: Date.now() };
    S.practiceLast = key;
    saveState();
  }
  function restorePractice(key) {
    var ses = S.practiceSessions[key];
    if (!ses || !Array.isArray(ses.queue)) return false;
    var queue = ses.queue.filter(function (id) { return ALL_PRACTICE_BY_ID[id]; });
    if (!queue.length) return false;
    var p = defaultPractice();
    p.type = ses.type || 'single'; p.pool = ses.pool || 'main'; p.study = !!ses.study; p.chapter = ses.chapter == null ? 'all' : ses.chapter; p.order = ses.order || 'seq';
    p.wrongOnly = !!ses.wrongOnly; p.customIds = Array.isArray(ses.customIds) ? ses.customIds.slice() : null;
    p.customTitle = ses.customTitle || ''; p.customKey = ses.customKey || '';
    p.queue = queue; p.idx = Math.min(Math.max(0, ses.idx || 0), queue.length - 1);
    p.selected = Array.isArray(ses.selected) ? ses.selected.slice() : [];
    p.submitted = !!ses.submitted; p.correct = !!ses.correct; p.chosen = ses.chosen || '';
    p.sessionAnswered = ses.sessionAnswered || 0; p.sessionCorrect = ses.sessionCorrect || 0; p.built = true;
    ui.practice = p; S.practiceLast = key;
    return true;
  }
  function switchPractice(pNew) {
    persistPractice();
    var key = practiceKey(pNew);
    var ses = S.practiceSessions[key];
    if (ses) {
      var sameCustom = !pNew.customIds || (Array.isArray(ses.customIds) && ses.customIds.length === pNew.customIds.length && ses.customIds.every(function (id) { return pNew.customIds.indexOf(id) >= 0; }));
      if (sameCustom && restorePractice(key)) { saveState(); return; }
    }
    ui.practice = pNew;
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', S.settings.theme === 'auto' ? '' : S.settings.theme);
  }
  var VIEWS = ['home', 'practice', 'xxt', 'exam', 'big', 'wrong', 'data'];
  function hashView() {
    var v = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return VIEWS.indexOf(v) >= 0 ? v : 'home';
  }
  ui.view = hashView();
  if (S.practiceLast) restorePractice(S.practiceLast);
  applyTheme();
  var examTimer = null;
  var toastTimer = null;

  /* ---------- generic helpers ---------- */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? pad(h) + ':' : '') + pad(m) + ':' + pad(s);
  }
  function fmtDate(ts) {
    var d = new Date(ts || Date.now());
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }
  function closeModal() { var m = $('#modalOverlay'); if (m) m.remove(); }
  function openModal(html) {
    closeModal();
    var mask = document.createElement('div');
    mask.className = 'modal-overlay'; mask.id = 'modalOverlay';
    mask.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });
    document.body.appendChild(mask);
  }
  function confirmModal(title, body, okText, okClass, action) {
    openModal('<h3>' + esc(title) + '</h3><p>' + body + '</p><div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="close-modal">取消</button><button type="button" class="btn ' + okClass + '" data-action="' + action + '">' + esc(okText) + '</button></div>');
  }
  function go(view) {
    if (VIEWS.indexOf(view) < 0) view = 'home';
    ui.view = view;
    var h = '#/' + view;
    if (location.hash !== h) location.hash = h;
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () {
    var v = hashView();
    if (v !== ui.view) { ui.view = v; render(); window.scrollTo(0, 0); }
  });
  window.addEventListener('popstate', function () {
    var v = hashView();
    if (v !== ui.view) { ui.view = v; render(); window.scrollTo(0, 0); }
  });

  function scrollTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function fmtAnswer(text) {
    var s = String(text || '').replace(/\r/g, '').trim();
    if (!s) return '<p class="muted">暂无内容</p>';
    s = s.replace(/([。；！？])\s*(?=[（(]\s*(?:\d+|[一二三四五六七八九十]+)\s*[）)])/g, '$1\n');
    s = s.replace(/([。；！？])\s*(?=\d+[\.、．]\s*[\u4e00-\u9fff])/g, '$1\n');
    s = s.replace(/([。；！？])\s*(?=(?:首先|其次|再次|最后)[，,])/g, '$1\n');
    return s.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (line) {
      var l = esc(line);
      l = l.replace(/[（(]\s*(\d+)\s*分\s*[）)]/g, '<span class="score-mark">（$1分）</span>');
      return '<p>' + l + '</p>';
    }).join('');
  }
  function normKw(s) { return String(s || '').replace(/[\s，,、。；;：:（）()“”"‘’'·.]/g, ''); }
  function kwHits(text, keywords) {
    var t = normKw(text);
    return keywords.map(function (k) { return t.indexOf(normKw(k)) >= 0; });
  }
  function isCorrect(q, chosen) {
    if (!chosen) return false;
    if (q.type === 'judge') return chosen === q.answer;
    if (q.type === 'multi') return chosen.split('').sort().join('') === q.answer.split('').sort().join('');
    return chosen === q.answer;
  }
  function answerDisplay(q, val) {
    if (!val) return '未作答';
    if (q.type === 'judge') return val;
    return val.split('').join(' ');
  }
  function multiVerdict(q, chosen) {
    var c = chosen.split(''), a = q.answer.split('');
    var allIn = c.every(function (x) { return a.indexOf(x) >= 0; });
    var hasAll = a.every(function (x) { return c.indexOf(x) >= 0; });
    if (allIn && !hasAll) return '少选';
    if (hasAll && !allIn) return '多选';
    return '回答错误';
  }

  function computeStats() {
    var st = { seen: 0, attempts: 0, correctAttempts: 0, wrongOpen: 0, resolved: 0, mastered: 0, stars: 0, accuracy: 0 };
    OBJ_ITEMS.forEach(function (q) {
      var p = S.obj[q.id];
      if (!p || !p.seen) return;
      st.seen++; st.attempts += p.seen || 0; st.correctAttempts += p.correct || 0;
      if (p.wrong > 0 && !p.resolved) st.wrongOpen++;
      if (p.wrong > 0 && p.resolved) st.resolved++;
      if (p.starred) st.stars++;
    });
    BIG_ITEMS.forEach(function (q) { var p = S.big[q.id]; if (p && p.mastered) st.mastered++; });
    st.accuracy = st.attempts ? Math.round(st.correctAttempts / st.attempts * 100) : 0;
    return st;
  }
  function statsForType(type) {
    var arr = type === 'single' ? SINGLES : type === 'multi' ? MULTIS : JUDGES;
    var o = { total: arr.length, seen: 0, attempts: 0, correct: 0, accuracy: 0 };
    arr.forEach(function (q) {
      var p = S.obj[q.id]; if (!p || !p.seen) return;
      o.seen++; o.attempts += p.seen || 0; o.correct += p.correct || 0;
    });
    o.accuracy = o.attempts ? Math.round(o.correct / o.attempts * 100) : 0;
    return o;
  }
  function openWrongCount(type, pool) {
    var base = pool === 'xxt' ? XXT_ITEMS : pool === 'all' ? ALL_PRACTICE_ITEMS : OBJ_ITEMS;
    var arr = type ? base.filter(function (q) { return q.type === type; }) : base;
    var n = 0;
    arr.forEach(function (q) {
      var p = q.xxt ? (S.xxt || {})[q.id] : S.obj[q.id];
      if (p && p.wrong > 0 && !p.resolved) n++;
    });
    return n;
  }
  function xxtRollup(items) {
    var list = items || XXT_ITEMS;
    var o = { total: list.length, done: 0, good: 0, acc: 0, wrongOpen: 0, wrongBook: 0, resolved: 0 };
    list.forEach(function (q) {
      var p = S.xxt && S.xxt[q.id];
      if (!p || !p.seen) return;
      o.done++;
      if (p.lastCorrect) o.good++;
      if (p.wrong > 0 && !p.resolved) o.wrongOpen++;
      if (p.wrong > 0 && p.resolved) o.resolved++;
    });
    o.acc = o.done ? Math.round(o.good / o.done * 100) : 0;
    o.wrongBook = o.wrongOpen + o.resolved;
    return o;
  }

  /* ---------- home ---------- */
  function renderHome() {
    var st = computeStats();
    var xs = xxtRollup();
    var counts = DATA.meta.counts;
    var c = DATA.meta.exam;
    var maxChapter = Math.max.apply(null, CHAPTERS.map(function (x) { return x.total; }).concat([1]));
    var predShortDone = PRED_SHORT.filter(function (q) { var p = S.big[q.id]; return p && p.mastered; }).length;
    var predEssayDone = PRED_ESSAY.filter(function (q) { var p = S.big[q.id]; return p && p.mastered; }).length;
    var fiveOpt = MULTIS.filter(function (q) { return q.options.length === 5; }).length;
    var chaptersHtml = CHAPTERS.map(function (ch) {
      var w = Math.round(ch.total / maxChapter * 100);
      return '<div class="chapter-row" title="' + esc(ch.name) + '"><div class="chapter-row-top"><span>' + esc(ch.short) + ' ' + esc(ch.name.replace(ch.short, '').trim()) + '</span><b>' + ch.total + ' 题</b></div><div class="chapter-track"><div class="chapter-fill" style="width:' + w + '%"></div></div></div>';
    }).join('');
    var recent = S.examHistory.slice(0, 3).map(function (ex) {
      var done = subjectiveComplete(ex);
      var score = done ? examTotal(ex) : ex.objectiveScore;
      return '<div class="recent-item"><div class="recent-score">' + score + '<small>' + (done ? '/ 100' : '/ 60 客观') + '</small></div><div class="recent-info"><strong>' + (ex.mode === 'predicted' ? '老师预测 · 主观题' : '全库随机 · 主观题') + '</strong><span>' + fmtDate(ex.submittedAt || ex.startedAt) + ' · 正确率 ' + examObjectiveAccuracy(ex) + '%</span></div><button type="button" class="btn btn-soft btn-sm" data-open-exam-result="' + esc(ex.id) + '">查看</button></div>';
    }).join('');
    var priorityHint = '';
    if (!st.seen && !xs.done) priorityHint = '还没开始。先背 1 道预测简答，再刷 10 道判断题热身。';
    else if (st.wrongOpen + xs.wrongOpen) priorityHint = '有 ' + (st.wrongOpen + xs.wrongOpen) + ' 道待巩固错题，先把它们消灭掉。';
    else if (predShortDone + predEssayDone < PRED_ALL.length) priorityHint = '客观题手感不错，老师预测大题还剩 ' + (PRED_ALL.length - predShortDone - predEssayDone) + ' 道没标记掌握。';
    else priorityHint = '预测大题已全部过了一遍，做一套模考保持手感。';


    var continueHtml = '';
    var sesKeys = Object.keys(S.practiceSessions || {}).filter(function (k) { var x = S.practiceSessions[k]; return x && Array.isArray(x.queue) && x.queue.length && (x.idx || 0) < x.queue.length; })
      .sort(function (a, b) { return (S.practiceSessions[b].updatedAt || 0) - (S.practiceSessions[a].updatedAt || 0); }).slice(0, 6);
    if (sesKeys.length) {
      continueHtml = '<div class="chapter-card card" style="margin-bottom:16px"><div class="mini-title"><h3>继续刷题</h3><span>每个题池单独保存进度，刷新不丢</span></div><div class="quick-grid">' +
        sesKeys.map(function (k) {
          var x = S.practiceSessions[k];
          var label = x.customIds ? (x.customTitle || '专项重练') : ((x.pool === 'xxt' ? '学习通 · ' : '') + (TYPE_META[x.type] ? TYPE_META[x.type].label : x.type) + (x.chapter !== 'all' ? ' · 第' + x.chapter + '章' : '') + (x.order === 'random' ? ' · 随机' : ' · 顺序') + (x.wrongOnly ? ' · 只练错题' : ''));
          return '<button type="button" class="quick-card" data-action="resume-practice" data-key="' + esc(k) + '"><span class="quick-icon">' + icon('practice') + '</span><span class="quick-text"><strong>' + esc(label) + '</strong><span>第 ' + ((x.idx || 0) + 1) + ' / ' + x.queue.length + ' 题 · 已答 ' + (x.sessionAnswered || 0) + ' 题</span></span><span class="quick-arrow">' + icon('arrow', 'icon-sm') + '</span></button>';
        }).join('') + '</div></div>';
    }

    return '<div class="view"><section class="hero">' +
      '<div class="hero-watermark" aria-hidden="true">习</div>' +
      '<div class="hero-main"><span class="hero-eyebrow">2025.12 · 第9版第三次更新</span>' +
      '<h1>把厚题库，<br><em>读薄一点。</em></h1>' +
      '<p class="hero-lead">老师预测的大题先背熟，再用主题库把细节钉牢；学习通里的 667 道题单独收在独立题池。主题库单选 285、多选 285（含 15 道 A–E 五选项）、判断 90，进度保存在本机，登录学习站后自动同步。</p>' +
      '<div class="hero-actions"><button type="button" class="btn btn-light btn-lg" data-go="exam">' + icon('exam', 'icon-sm') + '开始全真模考</button><button type="button" class="btn btn-on-dark btn-lg" data-go="practice">' + icon('practice', 'icon-sm') + '刷主题库</button><button type="button" class="btn btn-on-dark btn-lg" data-go="xxt">' + icon('list', 'icon-sm') + '学习通题库</button><button type="button" class="btn btn-on-dark btn-lg" data-big-jump="pred">' + icon('book', 'icon-sm') + '背老师预测</button></div>' +
      '<div class="hero-meta"><div><strong>' + (SINGLES.length + MULTIS.length + JUDGES.length) + '</strong> 道主题库</div><div><strong>' + XXT_ITEMS.length + '</strong> 道学习通</div><div><strong>' + (SHORTS.length + ESSAYS.length) + '</strong> 道大题</div><div><strong>' + PRED_ALL.length + '</strong> 道老师预测</div></div></div>' +
      '<aside class="exam-panel"><div class="exam-panel-top"><div><span>EXAM PAPER · 满分</span><strong>100</strong></div><em>建议 ' + c.suggestedMinutes + ' 分钟</em></div>' +
      '<div class="score-bar" aria-hidden="true"><span class="seg-single" style="width:40%"></span><span class="seg-multi" style="width:10%"></span><span class="seg-judge" style="width:10%"></span><span class="seg-short" style="width:20%"></span><span class="seg-essay" style="width:20%"></span></div>' +
      '<div class="exam-legend"><div class="exam-legend-row"><i style="background:#e7bd7d"></i>单选 40×1<b>40分</b></div><div class="exam-legend-row"><i style="background:#d77868"></i>多选 5×2<b>10分</b></div><div class="exam-legend-row"><i style="background:#8fb5a0"></i>判断 10×1<b>10分</b></div><div class="exam-legend-row"><i style="background:#9ab2cc"></i>简答 2×10<b>20分</b></div><div class="exam-legend-row"><i style="background:#c8a7ca"></i>论述 1×20<b>20分</b></div></div>' +
      '<div class="exam-panel-note">' + icon('bulb', 'icon-sm') + '主观题不自动判分：对照参考答案与关键词自评。</div></aside></section>' +
      '<div class="stats-grid">' +
      statCard('practice', '已练客观题', st.seen + '<small>/ ' + OBJ_ITEMS.length + '</small>', '覆盖 ' + Math.round(st.seen / OBJ_ITEMS.length * 100) + '% · 共作答 ' + st.attempts + ' 次', '') +
      statCard('target', '累计正确率', st.attempts ? st.accuracy + '<small>%</small>' : '—', st.attempts ? '答对 ' + st.correctAttempts + ' / ' + st.attempts + ' 次' : '做题后开始统计', 'gold') +
      statCard('wrong', '待巩固错题', String(st.wrongOpen), st.resolved ? '已消灭 ' + st.resolved + ' 道' : '答错自动收进错题本', 'green') +
      statCard('book', '大题已掌握', st.mastered + '<small>/ ' + BIG_ITEMS.length + '</small>', '老师预测 ' + (predShortDone + predEssayDone) + ' / ' + PRED_ALL.length + ' 道', 'blue') +
      '</div>' + continueHtml +
      '<div class="dash-grid"><section>' +
      '<div class="section-head"><div><span class="eyebrow">START HERE</span><h2>今天从哪里开始</h2><p>' + esc(priorityHint) + '</p></div></div>' +
      '<div class="quick-grid">' +
      '<button type="button" class="quick-card" data-go="practice"><span class="quick-icon">' + icon('practice') + '</span><span class="quick-text"><strong>刷题训练</strong><span>单选、多选、判断分题型练，答完立即核对。</span></span><span class="quick-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '<button type="button" class="quick-card" data-go="xxt"><span class="quick-icon">' + icon('list') + '</span><span class="quick-text"><strong>学习通里的题</strong><span>' + XXT_ITEMS.length + ' 道 · 22 组 · 已做 ' + xs.done + ' 题，独立进度。</span></span><span class="quick-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '<button type="button" class="quick-card" data-go="exam"><span class="quick-icon">' + icon('exam') + '</span><span class="quick-text"><strong>全真模考</strong><span>40+5+10+2+1，按 100 分和计时完整走一遍。</span></span><span class="quick-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '<button type="button" class="quick-card" data-big-jump="pred"><span class="quick-icon">' + icon('book') + '</span><span class="quick-text"><strong>老师预测大题</strong><span>7 道简答 + 1 道论述：口诀、提纲、关键词和完整答案。</span></span><span class="quick-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '<button type="button" class="quick-card" data-go="wrong"><span class="quick-icon">' + icon('wrong') + '</span><span class="quick-text"><strong>错题重练</strong><span>' + (st.wrongOpen ? '还有 ' + st.wrongOpen + ' 道待巩固，重做答对自动移出。' : '目前没有待巩固错题，可以重做收藏题。') + '</span></span><span class="quick-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '</div>' +
      '<div class="chapter-card card"><div class="mini-title"><h3>各章客观题分布</h3><span>共 ' + OBJ_ITEMS.length + ' 道 · 点击刷题可按章筛选</span></div><div class="chapter-grid">' + chaptersHtml + '</div></div>' +
      '</section><aside>' +
      '<div class="priority-card card"><div class="mini-title"><h3>冲刺优先级</h3><span>按回报排序</span></div><div class="priority-list">' +
      '<button type="button" class="priority-item" data-big-jump="pred"><span class="priority-num">1</span><span class="priority-text"><strong>背老师预测 · 简答 7 道</strong><span>' + predShortDone + ' / 7 已掌握 · 先记口诀与提纲</span></span><span class="priority-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '<button type="button" class="priority-item" data-big-jump="pred"><span class="priority-num">2</span><span class="priority-text"><strong>背老师预测 · 论述 1 道</strong><span>' + predEssayDone + ' / 1 已掌握 · 自我革命引领社会革命</span></span><span class="priority-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '<button type="button" class="priority-item" data-go="wrong"><span class="priority-num">3</span><span class="priority-text"><strong>消灭待巩固错题</strong><span>' + (st.wrongOpen ? '还有 ' + st.wrongOpen + ' 道 · 重做答对自动移出' : '目前清空，保持住') + '</span></span><span class="priority-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '<button type="button" class="priority-item" data-practice-preset="multi"><span class="priority-num">4</span><span class="priority-text"><strong>多选专项：别漏 E</strong><span>' + fiveOpt + ' 道为五选项，少选 / 错选均不得分</span></span><span class="priority-arrow">' + icon('arrow', 'icon-sm') + '</span></button>' +
      '</div></div>' +
      '<div class="recent-card card"><div class="mini-title"><h3>最近模考</h3>' + (S.examHistory.length ? '<button type="button" class="btn btn-soft btn-sm" data-go="data">全部记录</button>' : '') + '</div>' + (recent || '<p class="recent-empty">还没有模考记录。准备好后点「开始全真模考」，系统会按 40+5+10+2+1 组卷。</p>') + '</div>' +
      '</aside></div></div>';
  }
  function statCard(ic, label, value, note, color) {
    return '<div class="stat-card"><span class="stat-icon ' + (color || '') + '">' + icon(ic) + '</span><div><span>' + label + '</span><strong>' + value + '</strong><p>' + esc(note) + '</p></div></div>';
  }

  /* ---------- practice ---------- */
  function buildPracticeQueue() {
    var p = ui.practice;
    var ids = [];
    if (p.customIds) ids = p.customIds.slice();
    else {
      var base = p.pool === 'xxt' ? XXT_ITEMS : OBJ_ITEMS;
      var items = base.filter(function (q) { return q.type === p.type; });
      if (p.pool !== 'xxt' && p.chapter !== 'all') items = items.filter(function (q) { return String(q.chapterNo) === String(p.chapter); });
      if (p.wrongOnly) items = items.filter(function (q) { var pr = q.xxt ? S.xxt[q.id] : S.obj[q.id]; return pr && pr.wrong > 0 && !pr.resolved; });
      if (p.order === 'random') items = shuffle(items);
      ids = items.map(function (q) { return q.id; });
    }
    p.queue = ids; p.idx = 0; p.selected = []; p.submitted = false; p.correct = false; p.chosen = '';
    p.sessionAnswered = 0; p.sessionCorrect = 0; p.built = true;
    persistPractice();
  }
  function resetPracticeFilter(type) {
    var p = defaultPractice();
    if (type) p.type = type;
    switchPractice(p);
  }
  function startCustomPractice(ids, title, opts) {
    if (typeof opts === 'string') opts = { key: opts };
    opts = opts || {};
    var p = defaultPractice();
    var xxtOnly = ids.length > 0 && ids.every(function (id) { return id.indexOf('xxt-') === 0; });
    p.type = opts.type || 'mixed';
    p.pool = opts.pool || (xxtOnly ? 'xxt' : 'main');
    p.study = !!opts.study;
    p.customIds = ids.slice(); p.customTitle = title || '错题重练'; p.customKey = opts.key || ''; p.built = false;
    switchPractice(p); go('practice');
  }
  function submitPracticeChoice(q, chosen) {
    var p = ui.practice;
    if (p.study || p.submitted || !chosen) return;
    var ok = isCorrect(q, chosen);
    p.submitted = true; p.correct = ok; p.chosen = chosen; p.selected = chosen.split('');
    p.sessionAnswered++; if (ok) p.sessionCorrect++;
    recordObjective(q.id, chosen, ok, true);
    persistPractice();
    var idx = p.idx;
    render();
    if (ok && S.settings.autoNext) {
      setTimeout(function () {
        if (ui.view === 'practice' && ui.practice.submitted && ui.practice.idx === idx) nextPractice();
      }, 1100);
    }
  }
  function nextPractice() {
    var p = ui.practice;
    if (!p.study && !p.submitted) return;
    p.idx++; p.selected = []; p.submitted = false; p.correct = false; p.chosen = '';
    persistPractice();
    if (p.idx >= p.queue.length) { render(); scrollTop(); }
    else render();
  }
  function practiceOptions(q, p) {
    var opts = q.type === 'judge'
      ? [{ k: 'A', v: '√', t: '正确　√' }, { k: 'B', v: '×', t: '错误　×' }]
      : q.options.map(function (t, i) { var k = 'ABCDE'[i]; return { k: k, v: k, t: t }; });
    var reveal = p.study || p.submitted;
    var chosen = p.submitted ? p.chosen : (q.type === 'multi' ? p.selected.slice().sort().join('') : '');
    return '<div class="options">' + opts.map(function (o) {
      var selected = chosen.indexOf(o.v) >= 0;
      var isAns = q.type === 'judge' ? q.answer === o.v : q.answer.indexOf(o.v) >= 0;
      var cls = '';
      if (reveal) {
        if (isAns) cls = 'correct' + (selected ? '' : ' missed');
        else if (selected) cls = 'wrong';
        else cls = 'dimmed';
      } else if (selected) cls = 'selected';
      var mark = '';
      if (reveal) mark = '<span class="option-mark">' + (isAns ? icon('check', 'icon-sm') : (selected ? icon('x', 'icon-sm') : '')) + '</span>';
      return '<button type="button" class="option-btn ' + cls + ' ' + (reveal ? 'locked' : '') + '" data-practice-option="' + o.v + '">' +
        '<span class="option-letter">' + o.k + '</span><span class="option-text">' + esc(o.t) + '</span>' + mark + '</button>';
    }).join('') + '</div>';
  }
  function renderPractice() {
    var p = ui.practice;
    if (!p.built) buildPracticeQueue();
    var isXxt = p.pool === 'xxt';
    var wrongCount = openWrongCount(p.type === 'mixed' ? null : p.type, isXxt ? 'xxt' : 'main');
    var head, tabs, controls, custom = '';
    if (isXxt) {
      head = '<div class="page-head"><span class="eyebrow">XUEXITONG · 学习通</span><h1>学习通里的题</h1><p>学习通独立题池：' + XXT_ITEMS.length + ' 道，进度单独统计；答错和收藏会并入全站错题本，背题模式不记入进度。</p></div>';
      tabs = '<div class="custom-banner"><span><strong>' + esc(p.customTitle || '学习通专项') + '</strong> · ' + (p.study ? '背题模式（不记进度）' : '刷题模式') + ' · 共 ' + p.queue.length + ' 题</span><button type="button" class="btn btn-soft btn-sm" data-action="back-to-xxt">返回学习通</button></div>';
      controls = '';
    } else {
      head = '<div class="page-head"><span class="eyebrow">PRACTICE · 主题库客观题</span><h1>刷题训练</h1><p>主题库按题库原表核对答案。单选题、判断题点选项即判分；多选题选好后提交，少选、错选都算答错。学习通题请在「学习通」专区单独刷。</p></div>';
      tabs = '<div class="type-tabs" role="tablist">' +
        [['single', '单选', SINGLES.length], ['multi', '多选', MULTIS.length], ['judge', '判断', JUDGES.length]].map(function (t) {
          var active = !p.customIds && p.type === t[0] ? ' active' : '';
          return '<button type="button" class="type-tab' + active + '" data-practice-type="' + t[0] + '">' + t[1] + '<small>' + t[2] + '</small></button>';
        }).join('') + '</div>';
      controls = '<div class="toolbar">' +
        '<span class="select-wrap"><select id="chapterFilter" aria-label="按章筛选"><option value="all"' + (p.chapter === 'all' ? ' selected' : '') + '>全部章节</option>' +
        CHAPTERS.map(function (c) { return '<option value="' + c.no + '"' + (String(p.chapter) === String(c.no) ? ' selected' : '') + '>' + esc(c.name) + '（' + c.total + '）</option>'; }).join('') + '</select></span>' +
        '<span class="segmented"><button type="button" class="' + (p.order === 'seq' ? 'active' : '') + '" data-practice-order="seq">顺序</button><button type="button" class="' + (p.order === 'random' ? 'active' : '') + '" data-practice-order="random">随机</button></span>' +
        '<button type="button" class="filter-chip' + (p.wrongOnly ? ' active' : '') + '" data-action="toggle-wrong-only">' + icon('wrong', 'icon-sm') + '只练错题<small>' + wrongCount + '</small></button>' +
        '<span class="toolbar-right"><button type="button" class="btn btn-soft btn-sm" data-action="restart-practice">' + icon('refresh', 'icon-sm') + '重新开始本组</button><button type="button" class="btn btn-soft btn-sm" data-action="shuffle-practice">' + icon('refresh', 'icon-sm') + '重新排题</button></span></div>';
      custom = p.customIds ? '<div class="custom-banner"><span><strong>' + esc(p.customTitle || '专项重练') + '</strong>　共 ' + p.queue.length + ' 题' + (p.customIds.length ? '，答对后原错题会自动标记为已消灭。' : '') + '</span><button type="button" class="btn btn-soft btn-sm" data-action="reset-practice-filter">回到常规刷题</button></div>' : '';
    }
    var main = '';
    if (!p.queue.length) {
      var emptyText = p.customIds ? '这一组里没有可练的题。' : p.wrongOnly ? '当前筛选下没有待巩固错题。' : '当前筛选下没有题目，换个章节或题型试试。';
      main = '<div class="card empty-state" style="margin-top:16px"><span class="empty-icon">' + icon('book', 'icon-lg') + '</span><h3>暂时没有题</h3><p>' + emptyText + '</p><button type="button" class="btn btn-soft" data-action="' + (isXxt ? 'back-to-xxt' : 'reset-practice-filter') + '">' + (isXxt ? '返回学习通' : '重置筛选') + '</button></div>';
    } else if (p.idx >= p.queue.length) {
      if (p.study) {
        main = '<div class="completion-card card"><span class="completion-mark">' + icon('check', 'icon-lg') + '</span><h2>这一组背完了</h2><p>本组共 ' + p.queue.length + ' 题。背题模式只展示正确答案，不记入做题进度；回到学习通可以再刷一遍检验。</p><div class="completion-actions"><button type="button" class="btn btn-primary" data-action="restart-practice">' + icon('refresh', 'icon-sm') + '再背一轮</button><button type="button" class="btn btn-soft" data-action="' + (isXxt ? 'back-to-xxt' : 'reset-practice-filter') + '">' + (isXxt ? '返回学习通' : '回到常规刷题') + '</button></div></div>';
      } else {
        var acc = p.sessionAnswered ? Math.round(p.sessionCorrect / p.sessionAnswered * 100) : 0;
        main = '<div class="completion-card card"><span class="completion-mark">' + icon('check', 'icon-lg') + '</span><h2>这一组刷完了</h2><p>本组共作答 ' + p.sessionAnswered + ' 题，答对 ' + p.sessionCorrect + ' 题。错题已自动收进错题本，答对后会自动标记为已消灭。</p>' +
          '<div class="completion-stats"><div><strong>' + p.sessionAnswered + '</strong><span>本组作答</span></div><div><strong>' + p.sessionCorrect + '</strong><span>答对</span></div><div><strong>' + acc + '%</strong><span>正确率</span></div></div>' +
          '<div class="completion-actions"><button type="button" class="btn btn-primary" data-action="restart-practice">' + icon('refresh', 'icon-sm') + '再练一轮</button>' + (isXxt ? '<button type="button" class="btn btn-soft" data-action="back-to-xxt">返回学习通</button><button type="button" class="btn btn-ghost" data-go="wrong">去错题本</button>' : (p.customIds ? '<button type="button" class="btn btn-soft" data-action="reset-practice-filter">常规刷题</button>' : '<button type="button" class="btn btn-soft" data-action="practice-wrong-only">只练错题</button>') + '<button type="button" class="btn btn-ghost" data-go="exam">去模考</button>') + '</div></div>';
      }
    } else {
      var q = ALL_PRACTICE_BY_ID[p.queue[p.idx]];
      var pr = q.xxt ? ((S.xxt || {})[q.id] || {}) : (S.obj[q.id] || {});
      var progress = Math.round((p.idx + 1) / p.queue.length * 100);
      var hint = p.study ? '背题模式：正确答案已标出，不记入做题进度。' : q.type === 'multi' ? '多选题：可选 A–E，全部选对才算答对。' : q.type === 'judge' ? '判断题：点击“正确”或“错误”即判分。' : '单选题：点击选项即判分。';
      var metaBadges = q.xxt
        ? '<span class="badge badge-gold">学习通</span><span class="badge">' + esc(q.chapterShort || '') + '</span><span class="badge">原题号 ' + esc(q.originalNo) + '</span>'
        : '<span class="badge badge-red">' + TYPE_META[q.type].label + '</span><span class="badge">' + esc(chapterShort(q.chapter)) + '</span><span class="badge">原题号 ' + esc(q.originalNo) + '</span>';
      var card = '<div class="question-card card qcard" data-qid="' + esc(q.id) + '"><div class="q-topline"><div class="q-meta">' + metaBadges + (q.options && q.options.length === 5 ? '<span class="badge badge-gold">五选项 A–E</span>' : '') + '</div><div style="display:flex;align-items:center;gap:10px"><span class="q-progress-text">第 ' + (p.idx + 1) + ' / ' + p.queue.length + ' 题</span><button type="button" class="icon-btn' + (pr.starred ? ' starred' : '') + '" data-star-id="' + esc(q.id) + '" aria-label="收藏本题" title="收藏本题">' + icon('star', 'icon-sm') + '</button></div></div>' +
        '<div class="practice-progress"><i style="width:' + progress + '%"></i></div>' +
        '<h2 class="q-stem">' + esc(q.q) + '</h2><div class="q-hint">' + icon('bulb', 'icon-sm') + hint + '</div>' +
        practiceOptions(q, p) +
        (!p.study && q.type === 'multi' && !p.submitted ? '<div style="margin-top:16px"><button type="button" class="btn btn-primary" data-action="submit-practice"' + (p.selected.length ? '' : ' disabled') + '>提交答案（已选 ' + p.selected.length + ' 项）</button></div>' : '') +
        practiceFeedback(q, p) + '</div>';
      main = card;
    }
    return '<div class="view practice-wrap">' + head + tabs + controls + custom + main + '</div>';
  }
  function practiceFeedback(q, p) {
    var pr = q.xxt ? ((S.xxt || {})[q.id] || {}) : (S.obj[q.id] || {});
    var last = p.idx === p.queue.length - 1;
    if (p.study) {
      var source = q.source ? '<div class="feedback-small">' + esc(q.source) + '</div>' : '';
      return '<div class="feedback correct"><div class="feedback-title">' + icon('check', 'icon-sm') + '背题模式 · 正确答案</div><p class="feedback-line">正确答案：<strong>' + esc(answerDisplay(q, q.answer)) + '</strong></p>' + source + '<div class="feedback-small">背题模式不记入做题进度；想检验掌握程度，回到学习通点「刷题」。</div><div class="feedback-actions"><div class="feedback-actions-left"><button type="button" class="btn btn-soft btn-sm" data-star-id="' + esc(q.id) + '">' + icon('star', 'icon-sm') + (pr.starred ? '已收藏' : '收藏本题') + '</button><span class="kbd-tip"><kbd>Enter</kbd> 下一题</span></div><button type="button" class="btn btn-primary" data-action="next-practice">' + (last ? '完成本组' : '下一题') + icon('arrow', 'icon-sm') + '</button></div></div>';
    }
    if (!p.submitted) return '';
    var ok = p.correct;
    var title = ok ? '回答正确' : (q.type === 'multi' ? multiVerdict(q, p.chosen) : '回答错误');
    var iconName = ok ? 'check' : 'x';
    var small = '';
    if (q.type === 'multi' && q.options.length === 5) small += '<div class="feedback-small">提示：本题有 A–E 五个选项，E 项也在作答范围内。</div>';
    if (q.type === 'multi' && !ok) small += '<div class="feedback-small">多选按“全部选对”计对，少选、错选均不得分。</div>';
    if (q.source) small += '<div class="feedback-small">' + (q.xxt ? '' : '题库标注：') + esc(q.source) + '</div>';
    return '<div class="feedback ' + (ok ? 'correct' : 'wrong') + '"><div class="feedback-title">' + icon(iconName, 'icon-sm') + title + '</div>' +
      '<p class="feedback-line">正确答案：<strong>' + esc(answerDisplay(q, q.answer)) + '</strong>　·　你的答案：<strong>' + esc(answerDisplay(q, p.chosen)) + '</strong></p>' + small +
      '<div class="feedback-actions"><div class="feedback-actions-left"><button type="button" class="btn btn-soft btn-sm" data-star-id="' + esc(q.id) + '">' + icon('star', 'icon-sm') + (pr.starred ? '已收藏' : '收藏本题') + '</button><span class="kbd-tip"><kbd>Enter</kbd> 下一题</span></div><button type="button" class="btn btn-primary" data-action="next-practice">' + (last ? '完成本组' : '下一题') + icon('arrow', 'icon-sm') + '</button></div></div>';
  }

  /* ---------- 学习通独立题库 ---------- */
  function startXxtSession(ids, title, opts) {
    opts = opts || {};
    var list = ids.slice();
    if (opts.mode === 'random') list = shuffle(list);
    var p = defaultPractice();
    p.pool = 'xxt';
    p.type = opts.type || 'mixed';
    p.customIds = list;
    p.customTitle = title;
    p.study = opts.mode === 'study';
    p.customKey = 'xxt:' + title + (p.study ? ':study' : ':quiz');
    p.built = false;
    switchPractice(p);
    go('practice');
  }
  function renderXxt() {
    var meta = XDATA.meta || {};
    var st = xxtRollup();
    var total = XXT_ITEMS.length;
    var pct = total ? Math.round(st.done / total * 100) : 0;
    var byType = {};
    ['single', 'multi', 'judge'].forEach(function (type) {
      byType[type] = XXT_ITEMS.filter(function (q) { return q.type === type; });
    });
    var head = '<div class="page-head"><span class="eyebrow">XUEXITONG · 学习通题库</span><h1>学习通里的题</h1><p>来自《习思想学习通.docx》的 ' + XXT_SECTIONS.length + ' 组题，共 ' + total + ' 道：单选 ' + byType.single.length + '、多选 ' + byType.multi.length + '、判断 ' + byType.judge.length + '。学习通单独计进度，不混进 660 道主题库、模考和大题统计；答错、收藏会并入全站错题本。</p></div>';
    var hero = '<section class="xxt-hero"><span class="xxt-kicker">学习通 · 独立题池</span><h2>把学习通里的题，也刷一遍。</h2><p>按原文档的 22 组顺序保留：导论、第一至第三章有主课测验和练习题，第四至第十七章为练习题。支持单选、多选、判断分开刷，也支持随机刷和背题模式。</p><div class="xxt-actions">' +
      '<button type="button" class="btn btn-light btn-lg" data-action="xxt-start-all" data-mode="random">' + icon('play', 'icon-sm') + '随机刷全部（' + total + '）</button>' +
      '<button type="button" class="btn btn-on-dark" data-action="xxt-start-all" data-mode="order">' + icon('list', 'icon-sm') + '按原顺序刷</button>' +
      '<button type="button" class="btn btn-on-dark" data-action="xxt-start-all" data-mode="study">' + icon('book', 'icon-sm') + '背题模式 · 看答案</button>' +
      '<button type="button" class="btn btn-on-dark" data-action="xxt-wrong"' + (st.wrongOpen ? '' : ' disabled') + '>' + icon('wrong', 'icon-sm') + '只练学习通错题（' + st.wrongOpen + '）</button></div></section>';
    var panel = '<div class="xxt-panel card"><div class="xxt-stats">' +
      '<div><strong>' + st.done + '</strong><span>已做 / ' + total + '</span></div>' +
      '<div><strong>' + st.good + '</strong><span>当前做对</span></div>' +
      '<div><strong>' + (st.done ? st.acc + '%' : '—') + '</strong><span>正确率</span></div>' +
      '<div><strong>' + st.wrongOpen + '</strong><span>待巩固错题</span></div></div>' +
      '<div class="xxt-progress-bar"><i style="width:' + pct + '%"></i></div>' +
      '<p class="xxt-progress-note">学习通进度 <b>' + st.done + ' / ' + total + '</b>（' + pct + '%）· 背题模式不记入做题记录 · 重做答对后错题自动移出 · 收藏与错题可在错题本按「学习通」筛选。</p></div>';
    var kindCards = ['single', 'multi', 'judge'].map(function (type) {
      var list = byType[type];
      var rs = xxtRollup(list);
      var typePct = list.length ? Math.round(rs.done / list.length * 100) : 0;
      return '<div class="xxt-kind card"><div class="xxt-kind-head"><div><span class="badge badge-red">' + TYPE_META[type].label + '</span><strong>' + list.length + '</strong><small>道</small></div><span class="xxt-kind-stat">已做 ' + rs.done + ' / ' + list.length + ' · ' + (rs.done ? rs.acc + '%' : '—') + '</span></div>' +
        '<div class="xxt-progress-bar small"><i style="width:' + typePct + '%"></i></div>' +
        '<div class="xxt-kind-actions"><button type="button" class="btn btn-primary btn-sm" data-action="xxt-start-type" data-type="' + type + '" data-mode="order">顺序刷</button><button type="button" class="btn btn-soft btn-sm" data-action="xxt-start-type" data-type="' + type + '" data-mode="random">随机刷</button><button type="button" class="btn btn-ghost btn-sm" data-action="xxt-start-type" data-type="' + type + '" data-mode="study">背题</button></div></div>';
    }).join('');
    var sectionCards = XXT_SECTIONS.map(function (sec) {
      var items = XXT_ITEMS.filter(function (q) { return q.sec === sec.i; });
      var rs = xxtRollup(items);
      var secPct = items.length ? Math.round(rs.done / items.length * 100) : 0;
      return '<article class="xxt-card card"><div class="xxt-card-head"><span class="xxt-num">' + pad(sec.i) + '</span><div class="xxt-card-name"><h3>' + esc(sec.title) + '</h3><p>' + esc(sec.group) + ' · 共 ' + sec.count + ' 题 · 单选 ' + sec.single + ' / 多选 ' + sec.multi + ' / 判断 ' + sec.judge + '</p></div></div>' +
        '<div class="xxt-progress-bar small"><i style="width:' + secPct + '%"></i></div>' +
        '<div class="xxt-card-foot"><span class="xxt-card-stat">' + (rs.done ? '已做 ' + rs.done + ' / ' + items.length + ' · 正确率 ' + rs.acc + '%' : '还没做过') + '</span><span class="xxt-card-btns"><button type="button" class="btn btn-primary btn-sm" data-action="xxt-start-sec" data-sec="' + sec.i + '" data-mode="random">刷题</button><button type="button" class="btn btn-soft btn-sm" data-action="xxt-start-sec" data-sec="' + sec.i + '" data-mode="study">背题</button></span></div></article>';
    }).join('');
    var about = '<div class="data-card card xxt-about"><h3>学习通里的题 · 来源说明</h3><p>题目、选项和答案都来自《习思想学习通.docx》，共 ' + XXT_SECTIONS.length + ' 组、' + total + ' 条：单选 ' + byType.single.length + '、多选 ' + byType.multi.length + '、判断 ' + byType.judge.length + '；其中 ' + (meta.fiveOption || 0) + ' 道为 A–E 五选项多选题。原文档跨组重复出现的题保留，同一题干若在不同组配了不同选项或题型，按各自题目和选项对应答案；答案字母、选项顺序均按原文档录入。</p><p>原文档只给答案，没有解析；本页不额外编造解析。答错照样进全站错题本，收藏、学习进度和云同步都能用；学习通题不计入主题库 660 题进度和全真模考。</p><div class="xxt-cross"><button type="button" class="btn btn-soft btn-sm" data-go="practice">← 主题库刷题（' + OBJ_ITEMS.length + '）</button><button type="button" class="btn btn-soft btn-sm" data-go="wrong">错题本</button><button type="button" class="btn btn-soft btn-sm" data-go="data">数据与设置</button></div></div>';
    return '<div class="view xxt-wrap">' + head + hero + panel + '<div class="xxt-kind-grid">' + kindCards + '</div><div class="section-head"><div><span class="eyebrow">BY GROUP</span><h2>按原文档的 ' + XXT_SECTIONS.length + ' 组刷</h2><p>每组单独统计进度；点「刷题」随机练，点「背题」直接看正确答案。</p></div></div><div class="xxt-grid">' + sectionCards + '</div>' + about + '</div>';
  }

  /* ---------- exam ---------- */
  function sectionIds(exam, type) { return exam.sections[type] || []; }
  function examById(id) { for (var i = 0; i < S.examHistory.length; i++) if (S.examHistory[i].id === id) return S.examHistory[i]; return null; }
  function examGetQ(id) { return OBJ_BY_ID[id] || BIG_BY_ID[id]; }
  function examCurrentQ(exam) { return examGetQ(exam.order[exam.current]); }
  function examIsAnswered(exam, id) {
    if (OBJ_BY_ID[id]) return !!exam.answers[id];
    return !!(exam.bigAnswers[id] && exam.bigAnswers[id].trim());
  }
  function examAnswered(exam) { var n = 0; exam.order.forEach(function (id) { if (examIsAnswered(exam, id)) n++; }); return n; }
  function buildExam(mode, durationMin) {
    var sec = {};
    sec.single = shuffle(SINGLES).slice(0, 40).map(function (q) { return q.id; });
    sec.multi = shuffle(MULTIS).slice(0, 5).map(function (q) { return q.id; });
    sec.judge = shuffle(JUDGES).slice(0, 10).map(function (q) { return q.id; });
    var shortPool = mode === 'predicted' ? PRED_SHORT : SHORTS;
    var essayPool = mode === 'predicted' ? PRED_ESSAY : ESSAYS;
    sec.short = shuffle(shortPool).slice(0, 2).map(function (q) { return q.id; });
    sec.essay = shuffle(essayPool).slice(0, 1).map(function (q) { return q.id; });
    var order = sec.single.concat(sec.multi, sec.judge, sec.short, sec.essay);
    return { id: 'exam-' + Date.now(), mode: mode, durationMin: durationMin, startedAt: Date.now(), endsAt: durationMin ? Date.now() + durationMin * 60000 : null, sections: sec, order: order, answers: {}, bigAnswers: {}, flags: {}, current: 0, submitted: false };
  }
  function subjectiveComplete(exam) {
    if (!exam) return false;
    var ids = sectionIds(exam, 'short').concat(sectionIds(exam, 'essay'));
    if (!ids.length) return true;
    return ids.every(function (id) { return exam.subjectiveScores && typeof exam.subjectiveScores[id] === 'number'; });
  }
  function examTotal(exam) {
    var total = exam.objectiveScore || 0;
    var sc = exam.subjectiveScores || {};
    Object.keys(sc).forEach(function (id) { total += Number(sc[id]) || 0; });
    return total;
  }
  function examObjectiveAccuracy(exam) {
    var obj = sectionIds(exam, 'single').length + sectionIds(exam, 'multi').length + sectionIds(exam, 'judge').length;
    var right = 0;
    Object.keys(exam.results || {}).forEach(function (id) { if (exam.results[id].correct) right++; });
    return obj ? Math.round(right / obj * 100) : 0;
  }
  function timerText(exam) {
    if (!exam.endsAt) return '不限时';
    return fmtTime(Math.max(0, Math.ceil((exam.endsAt - Date.now()) / 1000)));
  }
  function clearExamClock() { if (examTimer) { clearInterval(examTimer); examTimer = null; } }
  function startExamClock() {
    clearExamClock();
    var exam = S.activeExam;
    if (!exam || exam.submitted) return;
    function tick() {
      if (ui.view !== 'exam' || ui.exam.mode !== 'active' || S.activeExam !== exam) { clearExamClock(); return; }
      var el = $('#examTimer');
      if (!exam.endsAt) { if (el) el.textContent = '不限时'; return; }
      var left = Math.max(0, Math.ceil((exam.endsAt - Date.now()) / 1000));
      if (el) { el.textContent = fmtTime(left); el.classList.toggle('warning', left <= 300); }
      if (left <= 0) { clearExamClock(); submitExam(true); }
    }
    tick();
    examTimer = setInterval(tick, 1000);
  }
  function renderExamSetup() {
    var active = S.activeExam;
    var head = '<div class="page-head"><span class="eyebrow">MOCK EXAM · 全真模考</span><h1>全真模考</h1><p>严格按考试题型组卷：单选 40×1、多选 5×2、判断 10×1、简答 2×10、论述 1×20，满分 100 分。客观题自动判分，主观题交卷后对照参考答案自评。</p></div>';
    if (active) {
      var left = active.endsAt ? Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000)) : null;
      var expired = left === 0;
      return '<div class="view exam-setup">' + head + '<div class="resume-card card"><h3>' + (expired ? '考试时间已到' : '还有一场模考没有交卷') + '</h3><p>' + (expired ? '进入后会按已作答情况自动交卷。' : '作答进度和主观题草稿保存在本机，关闭页面也不会丢。计时按开始时间连续计算。') + '</p>' +
        '<div class="resume-stats"><div class="resume-stat"><strong>' + examAnswered(active) + ' / ' + active.order.length + '</strong><span>已答题目</span></div><div class="resume-stat"><strong>' + (active.endsAt ? fmtTime(left) : '不限时') + '</strong><span>剩余时间</span></div><div class="resume-stat"><strong>' + (active.mode === 'predicted' ? '老师预测' : '全库随机') + '</strong><span>主观题来源</span></div></div>' +
        '<div class="resume-actions"><button type="button" class="btn btn-primary btn-lg" data-action="resume-exam">' + icon('play', 'icon-sm') + (expired ? '进入并交卷' : '继续考试') + '</button><button type="button" class="btn btn-danger-soft" data-action="discard-exam">' + icon('trash', 'icon-sm') + '放弃本次，重新组卷</button></div></div></div>';
    }
    var c = DATA.meta.exam;
    var rows = [['single', '一、单项选择题', 'single'], ['multi', '二、多项选择题', 'multi'], ['judge', '三、判断题', 'judge'], ['short', '四、简答题', 'short'], ['essay', '五、论述题', 'essay']].map(function (r) {
      var m = c[r[0]];
      return '<div class="paper-row"><span class="kind"><i class="paper-dot ' + r[2] + '"></i>' + r[1] + '</span><span class="calc">' + m.count + ' × ' + m.points + ' 分</span><span class="subtotal">' + (m.count * m.points) + ' 分</span></div>';
    }).join('');
    var predNote = PRED_SHORT.length + ' 道预测简答中抽 2 道；论述为预测卷唯一 1 道';
    return '<div class="view exam-setup">' + head + '<div class="exam-intro"><section class="paper-card card"><h3>试卷结构</h3><p>与期末 100 分题型一致，建议 ' + c.suggestedMinutes + ' 分钟。全程可标记不确定的题，交卷前随时回看。</p><div class="paper-table">' + rows + '<div class="paper-total"><span>合计</span><strong>100 分</strong></div></div>' +
      '<div class="audit-note">多选注意：题库中有 15 道为 A–E 五选项。模考按“全部选对得 2 分，少选、错选不得分”计分。</div></section>' +
      '<section class="config-card card"><h3>组卷设置</h3><p>客观题每次从题库随机抽取；主观题可选来源。</p><div class="mode-cards">' +
      '<label class="choice-card"><input type="radio" name="exam-mode" value="predicted"' + (ui.exam.setupMode === 'predicted' ? ' checked' : '') + '><span><span class="choice-title">老师预测优先（推荐）</span><span class="choice-desc">' + predNote + '，简答和论述都从老师划的重点里出。</span></span></label>' +
      '<label class="choice-card"><input type="radio" name="exam-mode" value="all"' + (ui.exam.setupMode === 'all' ? ' checked' : '') + '><span><span class="choice-title">全库随机</span><span class="choice-desc">简答从 ' + SHORTS.length + ' 道中抽 2 道，论述从 ' + ESSAYS.length + ' 道中抽 1 道，覆盖面更广。</span></span></label></div>' +
      '<div class="duration-row"><label for="examDuration">考试时长</label><select id="examDuration"><option value="120"' + (ui.exam.setupDuration === 120 ? ' selected' : '') + '>120 分钟（推荐）</option><option value="90"' + (ui.exam.setupDuration === 90 ? ' selected' : '') + '>90 分钟</option><option value="60"' + (ui.exam.setupDuration === 60 ? ' selected' : '') + '>60 分钟</option><option value="0"' + (ui.exam.setupDuration === 0 ? ' selected' : '') + '>不限时</option></select><span class="badge">满分 100</span></div>' +
      '<button type="button" class="btn btn-primary btn-lg" data-action="start-exam">' + icon('play', 'icon-sm') + '生成试卷并开始</button><div class="audit-note">开始后计时立即生效；退出会保留进度，但时间继续走。主观题草稿自动保存在本机。</div></section></div></div>';
  }
  function examOptionButtons(q, exam) {
    var opts = q.type === 'judge'
      ? [{ k: 'A', v: '√', t: '正确　√' }, { k: 'B', v: '×', t: '错误　×' }]
      : q.options.map(function (t, i) { var k = 'ABCDE'[i]; return { k: k, v: k, t: t }; });
    var chosen = exam.answers[q.id] || '';
    return '<div class="options">' + opts.map(function (o) {
      var selected = chosen.indexOf(o.v) >= 0;
      return '<button type="button" class="option-btn ' + (selected ? 'selected' : '') + '" data-exam-option="' + o.v + '"><span class="option-letter">' + o.k + '</span><span class="option-text">' + esc(o.t) + '</span>' + (selected ? '<span class="option-mark">' + icon('check', 'icon-sm') + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function renderExamActive() {
    var exam = S.activeExam;
    if (!exam) { ui.exam.mode = 'setup'; return renderExamSetup(); }
    if (!Array.isArray(exam.order) || !exam.order.length) { ui.exam.mode = 'setup'; return renderExamSetup(); }
    if (exam.current < 0 || exam.current >= exam.order.length) exam.current = 0;
    var qid = exam.order[exam.current];
    var q = examGetQ(qid);
    var secInfo = null;
    for (var i = 0; i < EXAM_SECTIONS.length; i++) {
      var sec = EXAM_SECTIONS[i]; var ids = sectionIds(exam, sec.type); var pos = ids.indexOf(qid);
      if (pos >= 0) { secInfo = { label: sec.label, points: sec.points, pos: pos, total: ids.length }; break; }
    }
    if (!secInfo) secInfo = { label: '', points: 0, pos: 0, total: 1 };
    var total = exam.order.length;
    var answered = examAnswered(exam);
    var top = '<div class="exam-top"><div class="exam-top-left"><div class="exam-top-title"><strong>全真模考 · ' + (exam.mode === 'predicted' ? '老师预测主观题' : '全库随机主观题') + '</strong><span id="examProgressText">已答 ' + answered + ' / ' + total + ' 题 · 标记 ' + Object.keys(exam.flags || {}).filter(function (k) { return exam.flags[k]; }).length + ' 题</span></div></div><div class="exam-top-right"><span class="timer-chip' + (exam.endsAt && (exam.endsAt - Date.now()) <= 300000 ? ' warning' : '') + '">' + icon('clock', 'icon-sm') + '<span id="examTimer">' + timerText(exam) + '</span></span><button type="button" class="btn btn-ghost btn-sm" data-go="home">暂存退出</button><button type="button" class="btn btn-primary btn-sm" data-action="exam-submit">交卷</button></div></div>';
    var body = '<div class="exam-question card"><div class="exam-section-label"><strong>' + secInfo.label + '（' + (secInfo.pos + 1) + ' / ' + secInfo.total + '）</strong><span>本题 ' + secInfo.points + ' 分　·　第 ' + (exam.current + 1) + ' / ' + total + ' 题</span></div>';
    if (OBJ_BY_ID[qid]) {
      var hint = q.type === 'multi' ? '多选题：可选多项，全部选对得 ' + secInfo.points + ' 分，少选、错选不得分。' : q.type === 'judge' ? '判断题：点击“正确”或“错误”。' : '单选题：点击一个选项。';
      body += '<h2 class="q-stem">' + esc(q.q) + '</h2><div class="q-hint">' + icon('bulb', 'icon-sm') + hint + '</div>' + examOptionButtons(q, exam);
    } else {
      var val = (exam.bigAnswers && exam.bigAnswers[qid]) || '';
      body += '<div class="q-meta" style="margin-bottom:10px"><span class="badge badge-red">' + TYPE_META[q.type].label + '</span><span class="badge">' + esc(chapterShort(q.chapter)) + '</span>' + (q.isPredicted ? '<span class="badge badge-gold">老师预测</span>' : '') + '</div>' +
        '<h2 class="q-stem">' + esc(q.question) + '</h2>' +
        '<textarea class="exam-textarea' + (q.type === 'essay' ? ' essay-area' : '') + '" id="examDraft" data-qid="' + esc(qid) + '" placeholder="' + (q.type === 'essay' ? '先搭框架，再展开论述。可写完整答案或关键词提纲，交卷后对照参考答案自评。' : '写出要点即可，交卷后对照参考答案与关键词自评。') + '">' + esc(val) + '</textarea>' +
        '<div class="draft-meta"><span>草稿自动保存在本机，交卷后显示参考答案</span><span>已写 <strong id="draftCount">' + val.trim().length + '</strong> 字</span></div>';
    }
    var flagged = !!(exam.flags && exam.flags[qid]);
    body += '<div class="exam-actions"><div class="exam-actions-left"><button type="button" class="btn btn-soft" data-action="exam-prev"' + (exam.current === 0 ? ' disabled' : '') + '>上一题</button><button type="button" class="btn btn-soft exam-flag-btn' + (flagged ? ' active' : '') + '" data-action="exam-flag">' + icon('flag', 'icon-sm') + (flagged ? '已标记' : '标记不确定') + '</button></div><div class="exam-actions-right">' + (exam.current === total - 1 ? '<button type="button" class="btn btn-primary" data-action="exam-submit">检查并交卷</button>' : '<button type="button" class="btn btn-primary" data-action="exam-next">下一题' + icon('arrow', 'icon-sm') + '</button>') + '</div></div></div>';
    var paletteHtml = EXAM_SECTIONS.map(function (sec) {
      var ids = sectionIds(exam, sec.type);
      if (!ids.length) return '';
      return '<div class="palette-group"><div class="palette-title"><span>' + TYPE_META[sec.type].label + '</span><span>' + ids.length + ' 题</span></div><div class="palette-grid">' + ids.map(function (id) {
        var idx = exam.order.indexOf(id);
        var cls = 'pal-btn' + (examIsAnswered(exam, id) ? ' answered' : '') + (idx === exam.current ? ' current' : '') + (exam.flags && exam.flags[id] ? ' flagged' : '');
        return '<button type="button" class="' + cls + '" data-action="exam-goto" data-index="' + idx + '" title="第 ' + (idx + 1) + ' 题">' + (idx + 1) + '</button>';
      }).join('') + '</div></div>';
    }).join('');
    var palette = '<aside class="exam-palette card"><div class="palette-summary"><h3>答题卡</h3><span id="paletteAnswered">' + answered + ' / ' + total + '</span></div>' + paletteHtml + '<div class="palette-legend"><span class="answered"><i></i>已答</span><span class="current"><i></i>当前</span><span class="flag"><i></i>标记</span></div></aside>';
    return '<div class="view">' + top + '<div class="exam-layout"><div id="examQuestionWrap">' + body + '</div>' + palette + '</div></div>';
  }
  function openSubmitModal() {
    var exam = S.activeExam; if (!exam) return;
    var total = exam.order.length, answered = examAnswered(exam), flagged = Object.keys(exam.flags || {}).filter(function (k) { return exam.flags[k]; }).length;
    var un = total - answered;
    openModal('<h3>' + (un ? '还有 ' + un + ' 题没答，确定交卷？' : '确定交卷？') + '</h3><p>共 ' + total + ' 题，已答 ' + answered + ' 题' + (flagged ? '，标记 ' + flagged + ' 题' : '') + '。交卷后客观题自动判分；简答和论述对照参考答案自评，自评完成后计入总分。</p><div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="close-modal">继续作答</button><button type="button" class="btn btn-primary" data-action="confirm-submit">确定交卷</button></div>');
  }
  function submitExam(auto) {
    var exam = S.activeExam; if (!exam || exam.submitted) return;
    closeModal(); clearExamClock();
    var points = { single: 1, multi: 2, judge: 1 };
    var results = {}, breakdown = {}, objectiveScore = 0;
    ['single', 'multi', 'judge'].forEach(function (type) {
      var ids = sectionIds(exam, type), correct = 0;
      ids.forEach(function (id) {
        var q = OBJ_BY_ID[id];
        var chosen = exam.answers[id] || '';
        var ok = !!chosen && isCorrect(q, chosen);
        if (ok) correct++;
        results[id] = { chosen: chosen, correct: ok };
        recordObjective(id, chosen, ok, false); // 未作答也记入错题本
      });
      breakdown[type] = { correct: correct, total: ids.length, score: correct * points[type], full: ids.length * points[type] };
      objectiveScore += correct * points[type];
    });
    exam.results = results; exam.objectiveBreakdown = breakdown; exam.objectiveScore = objectiveScore;
    exam.subjectiveScores = {}; exam.submitted = true; exam.submittedAt = Date.now(); exam.autoSubmitted = !!auto; exam.totalScore = objectiveScore;
    S.activeExam = null;
    S.examHistory.unshift(exam);
    S.examHistory = S.examHistory.slice(0, 50);
    saveState();
    ui.exam.mode = 'result'; ui.exam.resultId = exam.id;
    if (ui.view === 'exam') render(); else go('exam');
    if (auto) toast('考试时间到，已自动交卷');
  }
  function reviewItemHtml(exam, q, forceWrong) {
    var res = exam.results[q.id] || { chosen: '', correct: false };
    var your = res.chosen; var right = q.type === 'judge' ? q.answer : q.answer;
    var opts = q.type === 'judge'
      ? [{ k: 'A', v: '√', t: '正确 √' }, { k: 'B', v: '×', t: '错误 ×' }]
      : q.options.map(function (t, i) { var k = 'ABCDE'[i]; return { k: k, v: k, t: t }; });
    var optHtml = opts.map(function (o) {
      var isAns = q.type === 'judge' ? q.answer === o.v : q.answer.indexOf(o.v) >= 0;
      var chosen = q.type === 'judge' ? your === o.v : your.indexOf(o.v) >= 0;
      return '<div class="review-opt ' + (isAns ? 'correct' : (chosen ? 'wrong' : '')) + '"><b>' + o.k + '.</b><span>' + esc(o.t) + '</span></div>';
    }).join('');
    var num = exam.order.indexOf(q.id) + 1;
    return '<details class="review-item"><summary><span class="sum-left">第 ' + num + ' 题 · ' + TYPE_META[q.type].label + '　' + esc(q.q) + '</span><span class="sum-right ' + (res.correct ? 'good' : 'bad') + '">' + (res.correct ? '答对' : (your ? '你选 ' + esc(answerDisplay(q, your)) + ' → ' + esc(answerDisplay(q, right)) : '未作答 → ' + esc(answerDisplay(q, right)))) + '</span></summary><div class="review-body"><div class="review-stem">' + esc(q.q) + '</div><div class="review-opts">' + optHtml + '</div>' + (q.source ? '<div class="review-source">题库标注：' + esc(q.source) + '</div>' : '') + '</div></details>';
  }
  function renderExamResult() {
    var exam = examById(ui.exam.resultId) || S.examHistory[0];
    if (!exam) return '<div class="view result-wrap"><div class="card empty-state"><h3>还没有模考记录</h3><p>先完成一套模考，成绩和逐题回看会显示在这里。</p><button type="button" class="btn btn-primary" data-go="exam">去模考</button></div></div>';
    var done = subjectiveComplete(exam);
    var value = done ? examTotal(exam) : exam.objectiveScore;
    var max = done ? 100 : 60;
    var pct = Math.max(0, Math.min(100, Math.round(value / max * 100)));
    var b = exam.objectiveBreakdown || {};
    var breakdownHtml = ['single', 'multi', 'judge'].map(function (type) {
      var x = b[type] || { correct: 0, total: 0, score: 0, full: 0 };
      return '<div class="breakdown-card card"><span>' + TYPE_META[type].full + '</span><strong>' + x.score + '<small> / ' + x.full + '</small></strong><p>答对 ' + x.correct + ' / ' + x.total + ' 题</p></div>';
    }).join('');
    var title = exam.autoSubmitted ? '时间到，已自动交卷' : '模考完成';
    var sub = done ? '主观题自评已完成，总分已计入。' : '客观题已自动判分；请给简答和论述自评，完成后得到 100 分制总评。';
    var top = '<div class="result-top"><div class="score-ring" style="--p:' + pct + '"><div class="score-inner"><span class="score-num">' + value + '</span><span class="score-den">/ ' + max + ' · ' + (done ? '总评' : '客观题') + '</span></div></div><div class="result-title"><span class="eyebrow">RESULT · 模考结果</span><h1>' + title + '</h1><p>' + sub + '　完成于 ' + fmtDate(exam.submittedAt || exam.startedAt) + '，主观题来自' + (exam.mode === 'predicted' ? '老师预测池' : '全库随机池') + '。</p><div class="result-badges"><span class="badge badge-red">客观题 ' + exam.objectiveScore + ' / 60</span><span class="badge ' + (done ? 'badge-green' : 'badge-gold') + '">' + (done ? '总评 ' + examTotal(exam) + ' / 100' : '主观题待自评') + '</span>' + (exam.autoSubmitted ? '<span class="badge">自动交卷</span>' : '') + '</div></div></div>' + '<div class="breakdown-grid">' + breakdownHtml + '</div>';
    var subjHtml = '';
    sectionIds(exam, 'short').concat(sectionIds(exam, 'essay')).forEach(function (id, idx) {
      var q = BIG_BY_ID[id]; if (!q) return;
      var user = (exam.bigAnswers && exam.bigAnswers[id]) || '';
      var score = exam.subjectiveScores ? exam.subjectiveScores[id] : undefined;
      var scored = typeof score === 'number';
      var maxScore = q.type === 'short' ? 10 : 20;
      var opts = q.type === 'short' ? [[10, '熟练'], [8, '较熟'], [6, '基本'], [4, '不熟'], [0, '不会']] : [[20, '论述充分'], [17, '要点较全'], [14, '基本掌握'], [10, '缺漏较多'], [6, '仅少量'], [0, '不会']];
      var kwHtml = '';
      if (q.keywords && q.keywords.length) {
        var hits = kwHits(user, q.keywords);
        var n = hits.filter(Boolean).length;
        kwHtml = '<div class="keyword-check"><div class="keyword-check-head"><strong>关键词自检</strong><span>命中 ' + n + ' / ' + q.keywords.length + '（仅作对照提示，不是自动评分）</span></div><div class="keyword-row">' + q.keywords.map(function (k, i) { return '<span class="keyword ' + (hits[i] ? 'hit' : 'miss') + '">' + esc(k) + '</span>'; }).join('') + '</div></div>';
      } else {
        var pts = q.outline && q.outline.length ? q.outline : (q.autoPoints || []);
        kwHtml = '<div class="keyword-check"><div class="keyword-check-head"><strong>对照要点</strong><span>下面是参考答案的要点摘录</span></div><ul class="outline-check-list">' + pts.slice(0, 8).map(function (p) { return '<li><span>' + esc(p) + '</span></li>'; }).join('') + '</ul></div>';
      }
      var pill = scored ? '<span class="eval-score-pill done">自评 ' + score + ' / ' + maxScore + ' 分</span>' : '<span class="eval-score-pill">待自评 · 满分 ' + maxScore + '</span>';
      subjHtml += '<section class="eval-card card"><div class="eval-head"><div><span class="eyebrow">' + (q.type === 'short' ? '简答' : '论述') + ' · 第 ' + (idx + 1) + ' 题' + (q.isPredicted ? ' · 老师预测' : '') + '</span><h3>' + esc(q.question) + '</h3></div>' + pill + '</div>' +
        '<div class="eval-grid"><div class="eval-box"><div class="block-label">' + icon('practice', 'icon-sm') + '我的作答</div><div class="user-draft' + (user.trim() ? '' : ' empty') + '">' + (user.trim() ? esc(user) : '未作答。可以先回忆提纲，再对照右侧参考答案。') + '</div></div>' +
        '<div class="eval-box"><div class="block-label">' + icon('book', 'icon-sm') + '参考答案</div><div class="reference-answer eval-reference">' + fmtAnswer(q.answer) + (q.answerNote ? '<div class="answer-note">' + icon('bulb', 'icon-sm') + '<span>' + esc(q.answerNote) + '</span></div>' : '') + '</div></div></div>' + kwHtml +
        '<div class="self-score-row">' + opts.map(function (o) { return '<button type="button" class="score-btn' + (scored && Number(score) === o[0] ? ' selected' : '') + '" data-action="self-score" data-exam-id="' + esc(exam.id) + '" data-qid="' + esc(q.id) + '" data-score="' + o[0] + '">' + o[0] + ' 分 · ' + o[1] + '</button>'; }).join('') + '</div>' +
        '<p class="self-score-hint">按要点覆盖和表述完整度选一档；不确定时可以往低一档打分。自评只保存在你自己的设备上。</p></section>';
    });
    var allObj = sectionIds(exam, 'single').concat(sectionIds(exam, 'multi'), sectionIds(exam, 'judge'));
    var wrongHtml = '', rightIds = [];
    allObj.forEach(function (id) { var r = exam.results[id]; if (r && r.correct) rightIds.push(id); else wrongHtml += reviewItemHtml(exam, OBJ_BY_ID[id], true); });
    var rightHtml = rightIds.map(function (id) { return reviewItemHtml(exam, OBJ_BY_ID[id], false); }).join('');
    var review = '<div class="review-section"><div class="section-head"><div><span class="eyebrow">REVIEW · 逐题回看</span><h2>客观题回看</h2><p>答对 ' + rightIds.length + ' 道，答错或未答 ' + (allObj.length - rightIds.length) + ' 道。答错和未作答的题都已记入错题本。</p></div></div>' +
      (wrongHtml ? '<div class="review-list">' + wrongHtml + '</div>' : '<div class="audit-note">客观题全对，没有错题或漏答。</div>') +
      (rightHtml ? '<details class="fold"><summary>查看答对的 ' + rightIds.length + ' 道客观题</summary><div class="review-list">' + rightHtml + '</div></details>' : '') + '</div>';
    var actions = '<div class="result-actions"><button type="button" class="btn btn-primary btn-lg" data-action="exam-restart">' + icon('refresh', 'icon-sm') + '再考一套</button><button type="button" class="btn btn-soft" data-big-jump="pred">' + icon('book', 'icon-sm') + '去背预测大题</button><button type="button" class="btn btn-ghost" data-go="home">回首页</button></div>';
    return '<div class="view result-wrap">' + top + subjHtml + review + actions + '</div>';
  }
  function renderExam() {
    if (ui.exam.mode === 'active') return renderExamActive();
    if (ui.exam.mode === 'result') return renderExamResult();
    return renderExamSetup();
  }

  /* ---------- big questions ---------- */
  function bigList() {
    var tab = ui.big.tab, items;
    if (tab === 'pred') items = PRED_ALL.slice();
    else if (tab === 'word') items = BIG_ITEMS.filter(function (q) { return q.isWordFocus; });
    else if (tab === 'short') items = SHORTS.slice();
    else items = ESSAYS.slice();
    var search = ui.big.search.trim().toLowerCase();
    if (search) {
      items = items.filter(function (q) {
        var hay = [q.question, q.answer, q.chapter, q.memory || '', (q.outline || []).join(' '), (q.keywords || []).join(' '), q.teacherNote || ''].join(' ').toLowerCase();
        return hay.indexOf(search) >= 0;
      });
    }
    return items;
  }
  function bigBadges(q) {
    var b = '';
    b += '<span class="badge badge-red">' + TYPE_META[q.type].label + '</span>';
    if (q.isPredicted) b += '<span class="badge badge-red">' + icon('spark', 'icon-sm') + '老师预测</span>';
    if (q.isWordFocus) b += '<span class="badge badge-gold">Word 重点卷</span>';
    if (q.answerNote) b += '<span class="badge badge-green">原表未附答案 · 已补注</span>';
    if (S.big[q.id] && S.big[q.id].mastered) b += '<span class="badge badge-green">' + icon('check', 'icon-sm') + '已掌握</span>';
    return b;
  }
  function bigBodyHtml(q) {
    var outline = q.outline && q.outline.length ? q.outline : (q.autoPoints || []);
    var auto = !(q.outline && q.outline.length);
    var html = '';
    if (q.memory) html += '<div class="memory-box"><strong>口诀 / 骨架：</strong>' + esc(q.memory) + '</div>';
    if (outline.length) html += '<div style="margin-top:15px"><div class="block-label">' + icon('layer', 'icon-sm') + (auto ? '要点摘录 · 自动摘自参考答案' : '速记提纲') + '</div><ul class="outline-list">' + outline.map(function (p, i) { return '<li><span class="pt-num">' + pad(i + 1) + '</span><span>' + esc(p) + '</span></li>'; }).join('') + '</ul></div>';
    if (q.keywords && q.keywords.length) html += '<div style="margin-top:15px"><div class="block-label">' + icon('spark', 'icon-sm') + '关键词 · 自检用</div><div class="keyword-row">' + q.keywords.map(function (k) { return '<span class="keyword">' + esc(k) + '</span>'; }).join('') + '</div></div>';
    html += '<div class="answer-block"><div class="block-label">' + icon('book', 'icon-sm') + '参考答案 · 完整表述</div><div class="reference-answer">' + fmtAnswer(q.answer) + '</div>' + (q.answerNote ? '<div class="answer-note">' + icon('bulb', 'icon-sm') + '<span>' + esc(q.answerNote) + '</span></div>' : '') + '</div>';
    return html;
  }
  function renderBigList(items) {
    return '<div class="big-list">' + items.map(function (q, i) {
      var open = !!ui.big.expanded[q.id];
      return '<article class="big-card card' + (open ? ' open' : '') + '"><button type="button" class="big-head" data-big-toggle="' + esc(q.id) + '" aria-expanded="' + open + '"><span class="big-index">' + pad(i + 1) + '</span><span class="big-head-main"><span style="display:flex;gap:6px;flex-wrap:wrap">' + bigBadges(q) + '</span><span class="big-title">' + esc(q.question) + '</span><span class="big-sub"><span>' + esc(chapterShort(q.chapter)) + '</span><span>参考答案 ' + q.answer.length + ' 字</span>' + (q.keywords ? '<span>关键词 ' + q.keywords.length + ' 个</span>' : '') + '<span>已翻看 ' + ((S.big[q.id] || {}).reveals || 0) + ' 次</span></span></span><span class="big-chevron">' + icon('chevron') + '</span></button>' +
        (open ? '<div class="big-body">' + bigBodyHtml(q) + '<div class="big-actions"><button type="button" class="btn ' + ((S.big[q.id] || {}).mastered ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-action="big-master" data-id="' + esc(q.id) + '">' + icon('check', 'icon-sm') + ((S.big[q.id] || {}).mastered ? '已掌握 · 取消标记' : '标记为已掌握') + '</button><span class="spacer"></span><button type="button" class="btn btn-soft btn-sm" data-action="big-reveal-inline" data-id="' + esc(q.id) + '">' + icon('cards', 'icon-sm') + '用卡片背这道</button></div></div>' : '') + '</article>';
    }).join('') + '</div>';
  }
  function renderBigCard(items) {
    if (!items.length) return '';
    if (ui.big.cardIdx < 0) ui.big.cardIdx = 0;
    if (ui.big.cardIdx >= items.length) ui.big.cardIdx = 0;
    var q = items[ui.big.cardIdx];
    var revealed = !!ui.big.revealed;
    var top = '<div class="flash-top"><div style="display:flex;gap:6px;flex-wrap:wrap">' + bigBadges(q) + '<span class="badge">' + esc(chapterShort(q.chapter)) + '</span></div><span class="flash-progress">卡片 ' + (ui.big.cardIdx + 1) + ' / ' + items.length + '</span></div>';
    var qhtml = '<div class="flash-question">' + esc(q.question) + '</div>';
    var content;
    if (!revealed) {
      content = '<div class="flash-cover"><button type="button" class="btn btn-primary btn-lg" data-action="big-reveal">' + icon('book', 'icon-sm') + '显示参考答案与提纲</button><p>先在心里列一遍：这道题从哪几个方面答？</p></div>';
    } else {
      content = '<div class="flash-answer">' + bigBodyHtml(q) + '</div>';
    }
    var nav = '<div class="flash-nav"><div class="flash-nav-left"><button type="button" class="btn btn-soft btn-sm" data-action="big-prev"' + (ui.big.cardIdx === 0 ? ' disabled' : '') + '>' + icon('arrow', 'icon-sm') + '上一道</button><button type="button" class="btn btn-soft btn-sm" data-action="big-next"' + (ui.big.cardIdx === items.length - 1 ? ' disabled' : '') + '>下一道' + icon('arrow', 'icon-sm') + '</button></div><div class="flash-nav-right">' + (revealed ? '<button type="button" class="btn btn-ghost btn-sm" data-action="big-card-fuzzy">还模糊，过</button><button type="button" class="btn btn-primary btn-sm" data-action="big-card-master" data-id="' + esc(q.id) + '">' + icon('check', 'icon-sm') + '记住了</button>' : '<button type="button" class="btn btn-ghost btn-sm" data-action="big-master" data-id="' + esc(q.id) + '">' + icon('check', 'icon-sm') + '直接标记已掌握</button>') + '</div></div>';
    return '<div class="flashcard card qcard" data-qid="' + esc(q.id) + '">' + top + qhtml + content + nav + '</div>';
  }
  function bigResultsHtml() {
    var items = bigList();
    var meta = '<div class="big-result-meta"><span>共 ' + items.length + ' 道' + (ui.big.search.trim() ? ' · 搜索“' + esc(ui.big.search.trim()) + '”' : '') + '</span><span>' + (ui.big.mode === 'card' ? '卡片背诵：先回忆，再翻看' : '点击题目展开参考答案') + '</span></div>';
    if (!items.length) return meta + '<div class="card empty-state"><span class="empty-icon">' + icon('search', 'icon-lg') + '</span><h3>没有找到匹配的大题</h3><p>换一个关键词试试，比如“自我革命”“两个结合”“铜…”。</p><button type="button" class="btn btn-soft" data-action="clear-big-search">清空搜索</button></div>';
    return meta + (ui.big.mode === 'card' ? renderBigCard(items) : renderBigList(items));
  }
  function refreshBigResults() { var el = $('#bigResults'); if (el) el.innerHTML = bigResultsHtml(); }
  function renderBig() {
    var tab = ui.big.tab;
    var counts = { pred: PRED_ALL.length, short: SHORTS.length, essay: ESSAYS.length, word: BIG_ITEMS.filter(function (q) { return q.isWordFocus; }).length };
    var head = '<div class="page-head"><span class="eyebrow">BIG QUESTIONS · 大题背诵</span><h1>大题背诵</h1><p>老师预测的 7 道简答 + 1 道论述放在最前面。先记「口诀 / 骨架」和「速记提纲」，再回到完整表述，最后用关键词自检。</p></div>';
    var banner = '';
    if (tab === 'pred') banner = '<div class="big-banner"><p><strong>老师预测卷 · 8 道。</strong> 简答 7 道（含“党的领导是全面的”“新时代党的建设总要求”等），论述 1 道（以伟大自我革命引领伟大社会革命）。建议先背到能复述提纲，再追求逐字准确。</p><button type="button" class="btn btn-dark btn-sm" data-action="big-mode" data-mode="card">' + icon('cards', 'icon-sm') + '用卡片背这 8 道</button></div>';
    if (tab === 'word') banner = '<div class="big-banner"><p><strong>Word 重点卷 · 10 道。</strong> 这份 Word 里的题均能在题库中找到对应；带「老师预测」标记的题优先。</p></div>';
    var tabs = '<div class="type-tabs" role="tablist">' + [['pred', '老师预测', counts.pred], ['short', '全部简答', counts.short], ['essay', '全部论述', counts.essay], ['word', 'Word 重点卷', counts.word]].map(function (t) {
      return '<button type="button" class="type-tab' + (tab === t[0] ? ' active' : '') + '" data-big-tab="' + t[0] + '">' + t[1] + '<small>' + t[2] + '</small></button>';
    }).join('') + '</div>';
    var toolbar = '<div class="big-toolbar" style="margin-top:14px"><label class="search-box">' + icon('search', 'icon-sm') + '<input type="search" id="bigSearch" placeholder="搜索题目、关键词或章节，例如：自我革命 / 两个结合" value="' + esc(ui.big.search) + '" autocomplete="off"></label><span class="segmented"><button type="button" class="' + (ui.big.mode === 'list' ? 'active' : '') + '" data-action="big-mode" data-mode="list">' + icon('list', 'icon-sm') + '列表</button><button type="button" class="' + (ui.big.mode === 'card' ? 'active' : '') + '" data-action="big-mode" data-mode="card">' + icon('cards', 'icon-sm') + '卡片</button></span></div>';
    return '<div class="view big-wrap">' + head + tabs + banner + toolbar + '<div id="bigResults">' + bigResultsHtml() + '</div></div>';
  }
  function bigCardStep(delta) {
    var items = bigList(); if (!items.length) return;
    ui.big.cardIdx = (ui.big.cardIdx + delta + items.length) % items.length;
    ui.big.revealed = false;
    render(); scrollTop();
  }
  function bigCardAdvance() {
    var items = bigList(); if (!items.length) return;
    if (ui.big.cardIdx >= items.length - 1) {
      ui.big.revealed = false; ui.big.cardIdx = 0; render(); toast('这一组卡片过完了，已回到第一道'); return;
    }
    ui.big.cardIdx++; ui.big.revealed = false; render(); scrollTop();
  }

  /* ---------- wrong book ---------- */
  function wrongFiltered() {
    var tab = ui.wrong.tab, type = ui.wrong.type, pool = ui.wrong.pool || 'all';
    return ALL_PRACTICE_ITEMS.filter(function (q) {
      var p = q.xxt ? (S.xxt || {})[q.id] : S.obj[q.id]; if (!p) return false;
      if (pool === 'xxt' && !q.xxt) return false;
      if (pool === 'main' && q.xxt) return false;
      if (type !== 'all' && q.type !== type) return false;
      if (tab === 'open') return p.wrong > 0 && !p.resolved;
      if (tab === 'resolved') return p.wrong > 0 && p.resolved;
      return !!p.starred;
    });
  }
  function wrongCounts() {
    var c = { open: 0, resolved: 0, starred: 0 };
    ALL_PRACTICE_ITEMS.forEach(function (q) {
      var p = q.xxt ? (S.xxt || {})[q.id] : S.obj[q.id]; if (!p) return;
      if (p.wrong > 0 && !p.resolved) c.open++;
      if (p.wrong > 0 && p.resolved) c.resolved++;
      if (p.starred) c.starred++;
    });
    return c;
  }
  function renderWrong() {
    var cnt = wrongCounts();
    var items = wrongFiltered();
    var tabs = '<div class="type-tabs" role="tablist">' + [['open', '待巩固', cnt.open], ['resolved', '已消灭', cnt.resolved], ['starred', '收藏', cnt.starred]].map(function (t) {
      return '<button type="button" class="type-tab' + (ui.wrong.tab === t[0] ? ' active' : '') + '" data-wrong-tab="' + t[0] + '">' + t[1] + '<small>' + t[2] + '</small></button>';
    }).join('') + '</div>';
    var typeBar = '<div class="segmented" style="margin-left:2px">' + [['all', '全部'], ['single', '单选'], ['multi', '多选'], ['judge', '判断']].map(function (t) {
      return '<button type="button" class="' + (ui.wrong.type === t[0] ? 'active' : '') + '" data-wrong-type="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';
    var poolBar = '<div class="segmented" style="margin-left:2px">' + [['all', '全部来源'], ['main', '主题库 660'], ['xxt', '学习通 ' + XXT_ITEMS.length]].map(function (t) {
      return '<button type="button" class="' + ((ui.wrong.pool || 'all') === t[0] ? 'active' : '') + '" data-wrong-pool="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';
    var listHtml;
    if (!items.length) {
      var msg = ui.wrong.tab === 'open' ? ((ui.wrong.pool === 'xxt' ? '学习通' : '') + '待巩固错题是空的。刷题时答错的题会自动进来；重做答对后自动移出。') : ui.wrong.tab === 'resolved' ? '还没有已经消灭的错题。答对之前答错的题，就会出现在这里。' : '还没有收藏题目。刷题时点星标，就会出现在这里。';
      listHtml = '<div class="card empty-state"><span class="empty-icon">' + icon(ui.wrong.tab === 'starred' ? 'star' : 'check', 'icon-lg') + '</span><h3>' + (ui.wrong.tab === 'open' ? '错题本很干净' : '这里暂时是空的') + '</h3><p>' + msg + '</p><button type="button" class="btn btn-primary" data-go="' + (ui.wrong.pool === 'xxt' ? 'xxt' : 'practice') + '">' + (ui.wrong.pool === 'xxt' ? '去学习通刷题' : '去刷题') + '</button></div>';
    } else {
      listHtml = '<div class="wrong-list">' + items.map(function (q) {
        var p = (q.xxt ? (S.xxt || {})[q.id] : S.obj[q.id]) || {};
        var isResolved = p.wrong > 0 && p.resolved;
        var iconName = ui.wrong.tab === 'starred' && !(p.wrong > 0) ? 'star' : 'x';
        return '<article class="wrong-card card' + (isResolved ? ' resolved' : '') + (ui.wrong.tab === 'starred' ? ' starred-card' : '') + '"><span class="wrong-icon">' + icon(iconName, 'icon-sm') + '</span><div><div class="q-meta"><span class="badge badge-red">' + TYPE_META[q.type].label + '</span>' + (q.xxt ? '<span class="badge badge-gold">学习通</span>' : '') + '<span class="badge">' + esc(q.chapterShort || chapterShort(q.chapter)) + '</span>' + (isResolved ? '<span class="badge badge-green">已消灭</span>' : (p.wrong > 0 ? '<span class="badge badge-gold">答错 ' + p.wrong + ' 次</span>' : '<span class="badge badge-gold">已收藏</span>')) + '</div><h3 class="wrong-stem">' + esc(q.q) + '</h3><div class="wrong-answer-line">正确答案：<strong>' + esc(answerDisplay(q, q.answer)) + '</strong>' + (p.lastChoice ? '<span class="sep">·</span>上次作答：<span class="bad">' + esc(answerDisplay(q, p.lastChoice)) + '</span>' : '') + '</div></div><div class="wrong-actions"><button type="button" class="icon-btn' + (p.starred ? ' starred' : '') + '" data-star-id="' + esc(q.id) + '" title="收藏">' + icon('star', 'icon-sm') + '</button><button type="button" class="btn btn-primary btn-sm" data-action="redo-one" data-id="' + esc(q.id) + '">重做</button></div></article>';
      }).join('') + '</div>';
    }
    var redoLabel = ui.wrong.tab === 'open' ? '重练这 ' + items.length + ' 道待巩固错题' : ui.wrong.tab === 'resolved' ? '重练这 ' + items.length + ' 道已消灭错题' : '重练这 ' + items.length + ' 道收藏题';
    var toolbar = '<div class="wrong-toolbar"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + poolBar + typeBar + '</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-primary" data-action="redo-wrong-current"' + (items.length ? '' : ' disabled') + '>' + icon('practice', 'icon-sm') + redoLabel + '</button></div></div>';
    return '<div class="view wrong-wrap"><div class="page-head"><span class="eyebrow">WRONG BOOK · 错题本</span><h1>错题本</h1><p>刷题答错的题自动进来；重做一遍，答对后自动移到「已消灭」。收藏的题也会单独留在这里。</p></div>' + tabs + toolbar + listHtml + '</div>';
  }

  /* ---------- data & settings ---------- */
  function renderData() {
    var st = computeStats();
    var xs = xxtRollup();
    var typeRows = ['single', 'multi', 'judge'].map(function (type) {
      var s = statsForType(type);
      var w = s.total ? Math.round(s.seen / s.total * 100) : 0;
      return '<div class="type-progress-row"><div class="type-progress-top"><strong>' + TYPE_META[type].full + '</strong><span>已练 ' + s.seen + ' / ' + s.total + ' · 正确率 ' + (s.attempts ? s.accuracy + '%' : '—') + '</span></div><div class="type-track"><div class="type-fill" style="width:' + w + '%"></div></div></div>';
    }).join('');
    var bigRows = [
      ['老师预测 · 简答', PRED_SHORT.filter(function (q) { var p = S.big[q.id]; return p && p.mastered; }).length, PRED_SHORT.length],
      ['老师预测 · 论述', PRED_ESSAY.filter(function (q) { var p = S.big[q.id]; return p && p.mastered; }).length, PRED_ESSAY.length],
      ['全部简答', SHORTS.filter(function (q) { var p = S.big[q.id]; return p && p.mastered; }).length, SHORTS.length],
      ['全部论述', ESSAYS.filter(function (q) { var p = S.big[q.id]; return p && p.mastered; }).length, ESSAYS.length]
    ].map(function (r) {
      var w = r[2] ? Math.round(r[1] / r[2] * 100) : 0;
      return '<div class="type-progress-row"><div class="type-progress-top"><strong>' + r[0] + '</strong><span>' + r[1] + ' / ' + r[2] + '</span></div><div class="type-track"><div class="type-fill" style="width:' + w + '%;background:linear-gradient(90deg,#b18743,#d6ad6c)"></div></div></div>';
    }).join('');
    var chapterHtml = CHAPTERS.map(function (c) {
      var seen = 0, attempts = 0, correct = 0;
      OBJ_ITEMS.forEach(function (q) { if (q.chapterNo !== c.no) return; var p = S.obj[q.id]; if (p && p.seen) { seen++; attempts += p.seen || 0; correct += p.correct || 0; } });
      var w = c.total ? Math.round(seen / c.total * 100) : 0;
      var acc = attempts ? Math.round(correct / attempts * 100) + '%' : '—';
      return '<div class="chapter-stat-row"><span class="name" title="' + esc(c.name) + '">' + esc(c.name) + '</span><span class="chapter-track"><span class="chapter-fill" style="display:block;width:' + w + '%"></span></span><span class="nums">' + seen + '/' + c.total + ' · ' + acc + '</span></div>';
    }).join('');
    var histHtml;
    if (!S.examHistory.length) histHtml = '<p class="recent-empty">还没有模考记录。完成一套模考后，这里会保留最近 50 次成绩，点「查看」可以回看错题和自评。</p>';
    else {
      histHtml = '<div style="overflow-x:auto"><table class="history-table"><thead><tr><th>时间</th><th>主观题来源</th><th>客观 /60</th><th>总评 /100</th><th></th></tr></thead><tbody>' + S.examHistory.slice(0, 12).map(function (ex) {
        var done = subjectiveComplete(ex);
        return '<tr><td>' + fmtDate(ex.submittedAt || ex.startedAt) + '</td><td>' + (ex.mode === 'predicted' ? '老师预测' : '全库随机') + '</td><td class="num">' + ex.objectiveScore + '</td><td class="num">' + (done ? examTotal(ex) : '待自评') + '</td><td><button type="button" class="btn btn-soft btn-sm" data-open-exam-result="' + esc(ex.id) + '">查看</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    var excluded = (DATA.report && DATA.report.excluded ? DATA.report.excluded : []).concat((DATA.extensions || []).map(function (x) { return { type: '简答', originalNo: x.originalNo, reason: x.excludedReason && '题库原表标注“暂时不用，仅作拓展”', preview: x.question }; }));
    var excludedHtml = excluded.map(function (x) { return '<tr><td>' + esc(x.type) + '</td><td>' + esc(x.originalNo == null ? '—' : x.originalNo) + '</td><td>' + esc(x.reason) + '</td><td>' + esc(String(x.preview || '').slice(0, 58)) + '…</td></tr>'; }).join('');
    var fixes = (DATA.report && DATA.report.editorialFixes) || [];
    var fixesHtml = fixes.map(function (f) { return '<tr><td>' + esc(f.id) + '</td><td>' + esc(f.field) + '</td><td>' + esc(f.from) + '</td><td>' + esc(f.to) + '</td></tr>'; }).join('');
    var counts = DATA.meta.counts;
    var fiveOpt = MULTIS.filter(function (q) { return q.options.length === 5; }).length;
    return '<div class="view data-wrap"><div class="page-head"><span class="eyebrow">DATA · 学习数据</span><h1>数据与设置</h1><p>所有记录保存在当前浏览器（localStorage），不登录也能用；在学习站登录后，会自动同步到账号。换设备前请确认同步成功。</p></div>' +
      '<div class="data-grid"><section style="display:flex;flex-direction:column;gap:16px"><div class="data-card card"><h3>客观题进度</h3><p>做过的题按每题最近一次作答判断对错；正确率按累计作答次数统计。</p><div class="type-progress-list">' + typeRows + '</div><div class="audit-note">主题库已覆盖 <b>' + st.seen + ' / ' + OBJ_ITEMS.length + '</b> 道，累计作答 <b>' + st.attempts + '</b> 次，正确率 <b>' + (st.attempts ? st.accuracy + '%' : '—') + '</b>，待巩固错题 <b>' + st.wrongOpen + '</b> 道。</div><div class="audit-note"><b>学习通独立题池：</b>已做 <b>' + xs.done + ' / ' + xs.total + '</b> 道，当前做对 <b>' + xs.good + '</b> 道' + (xs.done ? '，正确率 <b>' + xs.acc + '%</b>' : '') + '，待巩固错题 <b>' + xs.wrongOpen + '</b> 道。<button type="button" class="btn btn-soft btn-sm" style="margin-left:8px" data-go="xxt">去学习通</button></div></div>' +
      '<div class="data-card card"><h3>大题掌握</h3><p>在「大题背诵」里标记「已掌握」，这里会同步统计。</p><div class="type-progress-list">' + bigRows + '</div></div>' +
      '<div class="data-card card"><h3>章节掌握</h3><p>按章看客观题覆盖与最近作答正确率。</p><div class="chapter-table">' + chapterHtml + '</div></div></section>' +
      '<section style="display:flex;flex-direction:column;gap:16px"><div class="data-card card"><h3>模考记录</h3><p>保留最近 50 次；点「查看」回到成绩页，可继续自评或逐题回看。</p>' + histHtml + '</div>' +
      '<div class="data-card card"><h3>题库与整理说明</h3><table class="info-table"><tbody><tr><th>单选</th><td>' + counts.single + ' 道</td></tr><tr><th>多选</th><td>' + counts.multi + ' 道，其中 ' + fiveOpt + ' 道为 A–E 五选项</td></tr><tr><th>判断</th><td>' + counts.judge + ' 道</td></tr><tr><th>简答</th><td>' + counts.short + ' 道（老师预测 ' + counts.shortPredicted + ' 道；其中 2 道由预测卷单独整理，2 道原表未附答案已按通行表述补注）</td></tr><tr><th>论述</th><td>' + counts.essay + ' 道（老师预测 ' + counts.essayPredicted + ' 道）</td></tr></tbody></table>' +
      '<div class="audit-note"><b>答案核对：</b>单选、多选按 Excel 原表逐题解析，并与「单选.docx / 多选.docx」中能对上的同题版本交叉核对，未发现答案冲突；判断 90 / 90 与 Word 版一致。Word 拆分版早于 Excel 最后一批增补，末尾 15–16 道二十届四中全会题仅在 Excel 中，已按 Excel 收录。多选 E 选项已完整解析，未漏计。</div>' +
      '<details class="fold"><summary>查看排除的 4 道拓展 / 非题目条目</summary><div style="overflow-x:auto"><table class="info-table"><thead><tr><th>题型</th><th>原序号</th><th>处理</th><th>内容</th></tr></thead><tbody>' + excludedHtml + '</tbody></table></div></details>' +
      '<details class="fold"><summary>查看 ' + fixes.length + ' 处文字与格式修订记录</summary><div style="overflow-x:auto"><table class="info-table"><thead><tr><th>题目 ID</th><th>字段</th><th>原文</th><th>修订</th></tr></thead><tbody>' + fixesHtml + '</tbody></table></div><div class="audit-note">只修订明显错字、数字间多余空格、重复标点和原表已注明需改的表述，不改变题目考点与答案字母。</div></details></div>' +
      '<div class="data-card card"><h3>设置与备份</h3><div class="settings-row"><div><strong>答对后自动下一题</strong><span>练习模式答对约 1 秒后自动进入下一题；答错不会跳过，方便看反馈。</span></div><label class="switch"><input type="checkbox" id="autoNextSetting"' + (S.settings.autoNext ? ' checked' : '') + '><span class="slider"></span></label></div>' +
      '<div class="settings-row"><div><strong>主题</strong><span>跟随系统，或固定浅色 / 深色。</span></div><span class="select-wrap"><select id="themeSetting" aria-label="主题"><option value="auto"' + (S.settings.theme === 'auto' ? ' selected' : '') + '>跟随系统</option><option value="light"' + (S.settings.theme === 'light' ? ' selected' : '') + '>浅色</option><option value="dark"' + (S.settings.theme === 'dark' ? ' selected' : '') + '>深色</option></select></span></div>' +
      '<div class="settings-row"><div><strong>本地保存</strong><span>进度保存在当前浏览器；登录学习站后会同步到账号（同步键 xisixiang-review-v1）。</span></div><span class="badge badge-green">运行中</span></div>' +
      '<div class="settings-actions"><button type="button" class="btn btn-soft" data-action="export-data">' + icon('download', 'icon-sm') + '导出学习数据</button><button type="button" class="btn btn-danger-soft" data-action="reset-data">' + icon('trash', 'icon-sm') + '清空全部进度</button></div></div></section></div></div>';
  }

  /* ---------- render shell ---------- */
  function renderView() {
    if (ui.view === 'practice') return renderPractice();
    if (ui.view === 'xxt') return renderXxt();
    if (ui.view === 'exam') return renderExam();
    if (ui.view === 'big') return renderBig();
    if (ui.view === 'wrong') return renderWrong();
    if (ui.view === 'data') return renderData();
    return renderHome();
  }
  function render() {
    clearExamClock();
    // 顶栏 / 底栏链接的激活态
    var navView = ui.view === 'practice' && ui.practice.pool === 'xxt' ? 'xxt' : ui.view;
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === navView); });
    root.innerHTML = renderView();
    if (ui.view === 'exam' && ui.exam.mode === 'active') startExamClock();
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var star = t.closest('[data-star-id]');
    if (star) {
      var sid = star.getAttribute('data-star-id');
      var sp = objP(sid); sp.starred = !sp.starred; saveState(); render(); toast(sp.starred ? '已收藏本题' : '已取消收藏'); return;
    }

    var goEl = t.closest('[data-go]');
    if (goEl) { go(goEl.getAttribute('data-go')); return; }

    var preset = t.closest('[data-practice-preset]');
    if (preset) { resetPracticeFilter(preset.getAttribute('data-practice-preset')); go('practice'); return; }

    var bigJump = t.closest('[data-big-jump]');
    if (bigJump) {
      ui.big.tab = bigJump.getAttribute('data-big-jump'); ui.big.search = ''; ui.big.mode = 'list'; ui.big.expanded = {}; ui.big.cardIdx = 0; ui.big.revealed = false;
      go('big'); return;
    }

    var resultBtn = t.closest('[data-open-exam-result]');
    if (resultBtn) {
      ui.exam.mode = 'result'; ui.exam.resultId = resultBtn.getAttribute('data-open-exam-result'); go('exam'); return;
    }

    /* practice */
    var pt = t.closest('[data-practice-type]');
    if (pt) { resetPracticeFilter(pt.getAttribute('data-practice-type')); render(); return; }
    var po = t.closest('[data-practice-order]');
    if (po) { var pn = Object.assign({}, ui.practice, { order: po.getAttribute('data-practice-order'), customIds: null, customKey: '', built: false }); switchPractice(pn); render(); return; }
    var popt = t.closest('[data-practice-option]');
    if (popt) {
      var pp = ui.practice; if (pp.submitted || pp.study) return;
      var pqq = ALL_PRACTICE_BY_ID[pp.queue[pp.idx]]; if (!pqq) return;
      var pv = popt.getAttribute('data-practice-option');
      if (pqq.type === 'multi') {
        var ix = pp.selected.indexOf(pv);
        if (ix >= 0) pp.selected.splice(ix, 1); else pp.selected.push(pv);
        persistPractice(); render(); return;
      }
      submitPracticeChoice(pqq, pv); return;
    }

    /* exam options */
    var eopt = t.closest('[data-exam-option]');
    if (eopt) {
      var exam = S.activeExam; if (!exam) return;
      var q = examCurrentQ(exam); if (!q || !OBJ_BY_ID[q.id]) return;
      var v = eopt.getAttribute('data-exam-option');
      if (q.type === 'multi') {
        var cur = (exam.answers[q.id] || '').split('').filter(Boolean);
        var ci = cur.indexOf(v);
        if (ci >= 0) cur.splice(ci, 1); else cur.push(v);
        exam.answers[q.id] = cur.sort().join('');
        if (!exam.answers[q.id]) delete exam.answers[q.id];
      } else {
        exam.answers[q.id] = v;
      }
      saveState(); render(); return;
    }

    var bigTab = t.closest('[data-big-tab]');
    if (bigTab) {
      ui.big.tab = bigTab.getAttribute('data-big-tab'); ui.big.search = ''; ui.big.expanded = {}; ui.big.cardIdx = 0; ui.big.revealed = false;
      render(); return;
    }
    var wt = t.closest('[data-wrong-tab]');
    if (wt) { ui.wrong.tab = wt.getAttribute('data-wrong-tab'); render(); return; }
    var wtype = t.closest('[data-wrong-type]');
    if (wtype) { ui.wrong.type = wtype.getAttribute('data-wrong-type'); render(); return; }
    var wpool = t.closest('[data-wrong-pool]');
    if (wpool) { ui.wrong.pool = wpool.getAttribute('data-wrong-pool'); render(); return; }
    var bigToggle = t.closest('[data-big-toggle]');
    if (bigToggle) {
      var bid = bigToggle.getAttribute('data-big-toggle');
      ui.big.expanded[bid] = !ui.big.expanded[bid]; render(); return;
    }

    var actEl = t.closest('[data-action]');
    if (!actEl) return;
    var act = actEl.getAttribute('data-action');
    if (act === 'close-modal') { closeModal(); return; }
    if (act === 'toggle-wrong-only') { var p2 = Object.assign({}, ui.practice, { wrongOnly: !ui.practice.wrongOnly, customIds: null, customKey: '', built: false }); switchPractice(p2); render(); return; }
    if (act === 'shuffle-practice') { var ps = Object.assign({}, ui.practice, { customIds: null, customKey: '', order: 'random', built: false }); persistPractice(); delete S.practiceSessions[practiceKey(ps)]; ui.practice = ps; render(); return; }
    if (act === 'reset-practice-filter') { resetPracticeFilter('single'); render(); return; }
    if (act === 'back-to-xxt') { go('xxt'); return; }
    if (act === 'submit-practice') { var p3 = ui.practice; var q3 = ALL_PRACTICE_BY_ID[p3.queue[p3.idx]]; if (q3 && q3.type === 'multi' && p3.selected.length) submitPracticeChoice(q3, p3.selected.slice().sort().join('')); return; }
    if (act === 'next-practice') { nextPractice(); return; }
    if (act === 'restart-practice') { delete S.practiceSessions[practiceKey(ui.practice)]; ui.practice.built = false; saveState(); render(); scrollTop(); return; }
    if (act === 'practice-wrong-only') { var pw = Object.assign({}, ui.practice, { wrongOnly: true, customIds: null, customKey: '', built: false }); switchPractice(pw); render(); scrollTop(); return; }
    if (act === 'xxt-start-all') { var xm = actEl.getAttribute('data-mode'); startXxtSession(XXT_ITEMS.map(function (q) { return q.id; }), '学习通 · ' + XXT_ITEMS.length + ' 题' + (xm === 'random' ? '随机' : xm === 'order' ? '顺序' : '背题'), { mode: xm }); return; }
    if (act === 'xxt-start-type') {
      var xt = actEl.getAttribute('data-type'), xmode = actEl.getAttribute('data-mode');
      var xtItems = XXT_ITEMS.filter(function (q) { return q.type === xt; });
      startXxtSession(xtItems.map(function (q) { return q.id; }), '学习通 · ' + TYPE_META[xt].label + (xmode === 'study' ? '背题' : xmode === 'random' ? '随机' : '顺序'), { mode: xmode, type: xt });
      return;
    }
    if (act === 'xxt-start-sec') {
      var xsec = Number(actEl.getAttribute('data-sec')), xsm = actEl.getAttribute('data-mode');
      var xsecObj = XXT_SECTIONS.filter(function (s) { return s.i === xsec; })[0];
      var xsecItems = XXT_ITEMS.filter(function (q) { return q.sec === xsec; });
      startXxtSession(xsecItems.map(function (q) { return q.id; }), '学习通 · ' + (xsecObj ? xsecObj.title : '第' + xsec + '组') + (xsm === 'study' ? ' · 背题' : ''), { mode: xsm });
      return;
    }
    if (act === 'xxt-wrong') {
      var xwids = XXT_ITEMS.filter(function (q) { var p = S.xxt[q.id]; return p && p.wrong > 0 && !p.resolved; }).map(function (q) { return q.id; });
      if (xwids.length) startXxtSession(xwids, '学习通 · 待巩固错题', { mode: 'order' });
      return;
    }
    if (act === 'start-exam') { S.activeExam = buildExam(ui.exam.setupMode, ui.exam.setupDuration); saveState(); ui.exam.mode = 'active'; render(); scrollTop(); return; }
    if (act === 'resume-exam') { ui.exam.mode = 'active'; render(); scrollTop(); return; }
    if (act === 'discard-exam') { confirmModal('放弃本次模考？', '当前试卷、已答选项和主观题草稿都会被清除，之后可以重新组卷。', '放弃并重来', 'btn-danger-soft', 'confirm-discard'); return; }
    if (act === 'confirm-discard') { closeModal(); S.activeExam = null; saveState(); render(); toast('已放弃本次模考'); return; }
    if (act === 'exam-prev') { var ex1 = S.activeExam; if (ex1 && ex1.current > 0) { ex1.current--; saveState(); render(); } return; }
    if (act === 'exam-next') { var ex2 = S.activeExam; if (ex2 && ex2.current < ex2.order.length - 1) { ex2.current++; saveState(); render(); } return; }
    if (act === 'exam-goto') { var ex3 = S.activeExam; var gi = Number(actEl.getAttribute('data-index')); if (ex3 && gi >= 0 && gi < ex3.order.length) { ex3.current = gi; saveState(); render(); } return; }
    if (act === 'exam-flag') { var ex4 = S.activeExam; if (!ex4) return; var fq = ex4.order[ex4.current]; ex4.flags = ex4.flags || {}; ex4.flags[fq] = !ex4.flags[fq]; saveState(); render(); return; }
    if (act === 'exam-submit') { openSubmitModal(); return; }
    if (act === 'confirm-submit') { closeModal(); submitExam(false); return; }
    if (act === 'exam-restart') { ui.exam.mode = 'setup'; ui.exam.resultId = null; go('exam'); return; }
    if (act === 'self-score') {
      var exs = examById(actEl.getAttribute('data-exam-id')); if (!exs) return;
      var sq = actEl.getAttribute('data-qid'); var sv = Number(actEl.getAttribute('data-score'));
      exs.subjectiveScores = exs.subjectiveScores || {}; exs.subjectiveScores[sq] = sv;
      exs.totalScore = examTotal(exs); saveState(); render(); toast('已记录自评 ' + sv + ' 分'); return;
    }
    if (act === 'big-mode') { ui.big.mode = actEl.getAttribute('data-mode'); ui.big.revealed = false; render(); return; }
    if (act === 'big-master') { var mid = actEl.getAttribute('data-id'); var mp = bigP(mid); mp.mastered = !mp.mastered; saveState(); render(); toast(mp.mastered ? '已标记为掌握' : '已取消掌握标记'); return; }
    if (act === 'big-reveal') { var cq = bigList()[ui.big.cardIdx]; if (cq) { bigP(cq.id).reveals = (bigP(cq.id).reveals || 0) + 1; saveState(); } ui.big.revealed = true; render(); return; }
    if (act === 'big-reveal-inline') { var rid = actEl.getAttribute('data-id'); var all = bigList(); var ri = all.map(function (x) { return x.id; }).indexOf(rid); if (ri >= 0) { ui.big.mode = 'card'; ui.big.cardIdx = ri; ui.big.revealed = true; bigP(rid).reveals = (bigP(rid).reveals || 0) + 1; saveState(); render(); scrollTop(); } return; }
    if (act === 'big-prev') { bigCardStep(-1); return; }
    if (act === 'big-next') { bigCardStep(1); return; }
    if (act === 'big-card-fuzzy') { var fq2 = bigList()[ui.big.cardIdx]; if (fq2) bigP(fq2.id).reveals = (bigP(fq2.id).reveals || 0) + 1; saveState(); bigCardAdvance(); return; }
    if (act === 'big-card-master') { var mq = bigList()[ui.big.cardIdx]; if (mq) { var bp = bigP(mq.id); bp.mastered = true; bp.reveals = (bp.reveals || 0) + 1; saveState(); } bigCardAdvance(); return; }
    if (act === 'clear-big-search') { ui.big.search = ''; render(); return; }
    if (act === 'resume-practice') { var rk = actEl.getAttribute('data-key'); persistPractice(); if (rk && restorePractice(rk)) { saveState(); go('practice'); } return; }
    if (act === 'redo-one') { var oid = actEl.getAttribute('data-id'); if (oid) startCustomPractice([oid], oid.indexOf('xxt-') === 0 ? '重做学习通错题' : '重做错题', { pool: oid.indexOf('xxt-') === 0 ? 'xxt' : 'main', key: 'custom:one:' + oid }); return; }
    if (act === 'redo-wrong-current') { var ids = wrongFiltered().map(function (x) { return x.id; }); if (ids.length) startCustomPractice(ids, ui.wrong.tab === 'open' ? '待巩固错题重练' : ui.wrong.tab === 'resolved' ? '已消灭错题重练' : '收藏题重练', { pool: ui.wrong.pool === 'xxt' ? 'xxt' : 'main', key: 'custom:' + ui.wrong.tab + ':' + ui.wrong.type + ':' + ui.wrong.pool }); return; }
    if (act === 'export-data') {
      try {
        var blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '习思想复习数据-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        toast('已导出学习数据'); return;
      } catch (err) { toast('导出失败，请换浏览器重试'); return; }
    }
    if (act === 'reset-data') { confirmModal('清空全部学习进度？', '将清除刷题记录、错题本、收藏、大题掌握、模考记录和草稿。题库本身不会删除，此操作不可恢复。', '确认清空', 'btn-danger-soft', 'confirm-reset'); return; }
    if (act === 'confirm-reset') { closeModal(); S = defaultState(); saveState(); ui.practice = defaultPractice(); ui.exam = { mode: 'setup', setupMode: 'predicted', setupDuration: 120, resultId: null }; ui.big = { tab: 'pred', search: '', mode: 'list', expanded: {}, cardIdx: 0, revealed: false }; ui.wrong = { tab: 'open', type: 'all', pool: 'all' }; applyTheme(); render(); toast('学习进度已清空'); return; }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'bigSearch') {
      ui.big.search = e.target.value; ui.big.cardIdx = 0; ui.big.revealed = false; refreshBigResults(); return;
    }
    if (e.target && e.target.id === 'examDraft') {
      var exam = S.activeExam; if (!exam) return;
      var qid = e.target.getAttribute('data-qid'); exam.bigAnswers = exam.bigAnswers || {}; exam.bigAnswers[qid] = e.target.value;
      saveState();
      var cnt = $('#draftCount'); if (cnt) cnt.textContent = e.target.value.trim().length;
      var idx = exam.order.indexOf(qid); var pal = document.querySelector('.pal-btn[data-index="' + idx + '"]'); if (pal) pal.classList.toggle('answered', !!e.target.value.trim());
      var ans = examAnswered(exam); var pa = $('#paletteAnswered'); if (pa) pa.textContent = ans + ' / ' + exam.order.length; var pt = $('#examProgressText'); if (pt) pt.textContent = '已答 ' + ans + ' / ' + exam.order.length + ' 题 · 标记 ' + Object.keys(exam.flags || {}).filter(function (k) { return exam.flags[k]; }).length + ' 题';
      return;
    }
  });
  document.addEventListener('change', function (e) {
    if (!e.target) return;
    if (e.target.id === 'chapterFilter') { var pc = Object.assign({}, ui.practice, { chapter: e.target.value, customIds: null, customKey: '', built: false }); switchPractice(pc); render(); return; }
    if (e.target.id === 'autoNextToggle') { S.settings.autoNext = !!e.target.checked; saveState(); return; }
    if (e.target.id === 'themeSetting') { S.settings.theme = e.target.value; saveState(); applyTheme(); toast('主题已切换'); return; }
    if (e.target.id === 'autoNextSetting') { S.settings.autoNext = !!e.target.checked; saveState(); toast(S.settings.autoNext ? '已开启：答对自动下一题' : '已关闭自动下一题'); return; }
    if (e.target.name === 'exam-mode') { ui.exam.setupMode = e.target.value; return; }
    if (e.target.id === 'examDuration') { var v = Number(e.target.value); ui.exam.setupDuration = v; return; }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); return; }
    if (ui.view !== 'practice' || e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return;
    var p = ui.practice; if (!p.built || p.idx >= p.queue.length) return;
    var q = ALL_PRACTICE_BY_ID[p.queue[p.idx]]; if (!q) return;
    var k = e.key.toUpperCase();
    if (p.study || p.submitted) {
      if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); nextPractice(); }
      return;
    }
    if (!p.submitted) {
      if (q.type === 'multi') {
        if (k.length === 1 && k >= 'A' && k <= 'E') {
          var idx = 'ABCDE'.indexOf(k); if (idx >= q.options.length) return;
          e.preventDefault();
          var ix = p.selected.indexOf(k); if (ix >= 0) p.selected.splice(ix, 1); else p.selected.push(k); persistPractice(); render();
        } else if (e.key === 'Enter' && p.selected.length) { e.preventDefault(); submitPracticeChoice(q, p.selected.slice().sort().join('')); }
      } else if (q.type === 'judge') {
        if (k === 'A' || k === '1') { e.preventDefault(); submitPracticeChoice(q, '√'); }
        else if (k === 'B' || k === '2' || e.key === 'ArrowRight') { e.preventDefault(); submitPracticeChoice(q, '×'); }
      } else if (k.length === 1 && k >= 'A' && k <= 'E') {
        var ii = 'ABCDE'.indexOf(k); if (ii < q.options.length) { e.preventDefault(); submitPracticeChoice(q, k); }
      }
    }
  });

  render();
})();
