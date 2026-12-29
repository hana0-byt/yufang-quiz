/* 药理学期末考点精讲 · 应用逻辑（无依赖，进度保存在浏览器 localStorage）
   做法参考 yufang-site：章节练习 / 错题本连对 2 次移出 / 刷题·背题切换 / 学习报告 / 单文件离线 */
(function () {
  'use strict';

  var P = window.PHARM || {};
  var CHAPTERS = (P.chapters || []).slice().sort(function (a, b) { return a.i - b.i; });
  var QUIZ = P.quiz || [];
  var YATI = P.yati || { quiz: [], shared: [], short: [], cases: [] };
  var XXT = P.xuexitong || { meta: {}, sections: [], quiz: [] };
  var XXT_QUIZ = XXT.quiz || [];
  var XXT_SECTIONS = XXT.sections || [];
  var XT2 = P.xuetong2 || { single: [], multi: [] };
  var XT2Q = (XT2.single || []).concat(XT2.multi || []);
  var COMPARE = P.comparisons || [];
  var RECALL = P.recall || [];
  var QUICK = P.quick || [];
  var FINALQ = P.finalQ || [];
  var byId = new Map();
  QUIZ.forEach(function (q) { byId.set(q.id, q); });
  (YATI.quiz || []).forEach(function (q) { byId.set(q.id, q); });
  XXT_QUIZ.forEach(function (q) { byId.set(q.id, q); });
  XT2Q.forEach(function (q) { byId.set(q.id, q); });
  var recallById = new Map();
  RECALL.forEach(function (c) { recallById.set(c.id, c); });
  var chByI = new Map();
  CHAPTERS.forEach(function (c) { chByI.set(c.i, c); });
  var compareById = new Map();
  COMPARE.forEach(function (c) { compareById.set(c.id, c); });

  // ---------- 背诵卡池：章节知识点 + 对比表 + 问答卡 ----------
  // 不用再单独维护一份数据：章节精讲里的每一条、每张对比表、每张回忆卡都会变成一张背诵卡。
  var RECITE = [];
  CHAPTERS.forEach(function (ch) {
    (ch.sections || []).forEach(function (sec, si) {
      (sec.items || []).forEach(function (it, ii) {
        RECITE.push({
          key: 'k' + ch.i + '-' + si + '-' + ii, ch: ch.i, kind: '知识点',
          front: sec.title + ' · ' + it.t, back: it.d
        });
      });
      if (sec.bullets && sec.bullets.length) {
        RECITE.push({
          key: 'b' + ch.i + '-' + si, ch: ch.i, kind: '要点',
          front: sec.title, sub: '把下面 ' + sec.bullets.length + ' 条完整说出来',
          back: sec.bullets.join('\n')
        });
      }
    });
  });
  COMPARE.forEach(function (c) {
    var lines = c.rows.map(function (r) { return r[0] + '：' + r.slice(1).join(' ／ '); });
    if (c.note) lines.push('注：' + c.note);
    RECITE.push({
      key: 'c' + c.id, ch: c.ch, kind: '对比表',
      front: c.title, sub: '按「' + c.cols.join(' / ') + '」把这张表说完整',
      back: lines.join('\n')
    });
  });
  RECALL.forEach(function (r) {
    RECITE.push({ key: 'q' + r.id, ch: r.ch, kind: '问答', front: r.q, back: r.a });
  });
  var reciteByKey = new Map();
  RECITE.forEach(function (c) { reciteByKey.set(c.key, c); });

  var APP = document.getElementById('app');
  var KEY = 'yaoli-review-v1';
  var VERSION = '2.1.7';
  var ui = { searchQuery: '', focusSearch: false };

  // ---------- 小工具 ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function letter(k) { return 'ABCDE'[k] || '?'; }
  function fmtDate(ts) { var d = new Date(ts); return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  // ---------- 题型/难度元数据 ----------
  var TYPE_LABEL = { single: '单选题', multi: '多选题', judge: '判断题', case: '病例分析题', morph: '形态识别题', compare: '鉴别对比题', mechanism: '机制分析题' };
  var DIFF_LABEL = { A: 'A 基础记忆', B: 'B 理解应用', C: 'C 综合分析' };
  var KEY_CHAPTERS = [1, 2, 3, 4, 5, 6, 7];
  var ALLQ = QUIZ.concat(YATI.quiz || []).concat(XXT_QUIZ).concat(XT2Q);
  var YATI_BANNER = '<a class="yati-banner" href="#/yati"><span class="yb-tag">期末押题 · 240 题</span><h2>药理押题专区</h2><p>医考帮题库 + 平时作业 / 测验押题：240 道（单选 200 + 多选 40）+ 简答 12 · PPT 自测 197 道另计</p><span class="yb-go">进入押题 →</span></a>';
  var XT2_BANNER = '<a class=\"yati-banner\" style=\"background:linear-gradient(135deg,#a7f3d0,#10b981 55%,#0f766e);color:#022c22\" href=\"#/xuetong2\"><span class=\"yb-tag\" style=\"background:#022c22;color:#a7f3d0\">学习通2 · 353 题</span><h2 style=\"color:#022c22\">学习通2 练习题</h2><p style=\"color:#022c22\">单选 244 + 多选 109，分开刷 · 每题带答案和详细解析</p><span class=\"yb-go\" style=\"background:#022c22;color:#a7f3d0\">进入学习通2 →</span></a>';
  function isMulti(q) { return Array.isArray(q.answer); }
  function answerSet(q) { return isMulti(q) ? q.answer.slice() : [q.answer]; }
  function selSet(sel) { return Array.isArray(sel) ? sel.slice() : [sel]; }
  function isCorrect(q, sel) {
    var a = answerSet(q).slice().sort(function (x, y) { return x - y; });
    var b = selSet(sel).slice().sort(function (x, y) { return x - y; });
    return a.length === b.length && a.every(function (v, i) { return v === b[i]; });
  }
  function lettersOf(sel) { return selSet(sel).slice().sort(function (x, y) { return x - y; }).map(letter).join(''); }
  function validSel(q, sel) {
    var arr = selSet(sel);
    return arr.length > 0 && arr.every(function (k) { return isFinite(k) && k >= 0 && k < q.options.length; });
  }
  function normSel(sel) { return Array.isArray(sel) ? sel.map(Number) : Number(sel); }
  function isKeyQuestion(q) { return !q.ext && KEY_CHAPTERS.indexOf(q.ch) >= 0 && q.diff !== 'A'; }
  function isExt(q) { return !!q.ext; }
  function kpStats() {
    var map = {};
    QUIZ.forEach(function (q) {
      var kp = q.kp || '未标注';
      if (!map[kp]) map[kp] = { kp: kp, ch: q.ch, total: 0, done: 0, good: 0, wrong: 0 };
      map[kp].total++;
      var r = state.records[q.id];
      if (r) { map[kp].done++; if (r.correct) map[kp].good++; if (isWrongRecord(r)) map[kp].wrong++; }
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  function weakKps(ci, limit) {
    return kpStats().filter(function (x) { return (ci == null || x.ch === ci) && x.done > 0 && (x.wrong > 0 || x.good / x.done < 0.6); })
      .sort(function (a, b) { return (b.wrong - a.wrong) || ((a.good / a.done) - (b.good / b.done)); })
      .slice(0, limit || 2);
  }

  var ICONS = {
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5Z"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    left: '<path d="m14.5 5-7 7 7 7"/>',
    right: '<path d="m9.5 5 7 7-7 7"/>',
    play: '<path d="M8 5.5v13l11-6.5-11-6.5Z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 6.5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    book: '<path d="M4 5.5c3-1 5.5-.8 8 1 2.5-1.8 5-2 8-1V19c-3-1-5.5-.8-8 1-2.5-1.8-5-2-8-1V5.5Z"/><path d="M12 6.5V20"/>',
    cards: '<rect x="4.5" y="7.5" width="11" height="12" rx="2"/><path d="M8 7.5V5.8A1.8 1.8 0 0 1 9.8 4h7.4A1.8 1.8 0 0 1 19 5.8v10.4a1.8 1.8 0 0 1-1.8 1.8h-1.7"/>',
    compare: '<path d="M4 5.5h6.5v13H4zM13.5 5.5H20v13h-6.5z"/><path d="M6.5 9h1.5M16 9h1.5M6.5 12.5h1.5M16 12.5h1.5"/>',
    bolt: '<path d="M13 2.5 4.5 14H10l-1 7.5L18 10h-5.5l.5-7.5Z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    clipboard: '<path d="M9 4h6a1 1 0 0 1 1 1v1h1.5A1.5 1.5 0 0 1 19 7.5v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-12A1.5 1.5 0 0 1 6.5 6H8V5a1 1 0 0 1 1-1Z"/><path d="M9 12h6M9 16h4"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; }

  // ---------- 状态 ----------
  function defaultState() {
    return {
      v: 1,
      records: {},
      cards: {},
      recite: { log: {}, session: null },
      visited: {},
      lastChapter: null,
      stars: [],
      daily: {},
      session: null,
      sessions: {},
      recall: null,
      lastGroup: null,
      settings: { theme: 'auto', font: 'standard', autoExplain: false }
    };
  }
  function normalizeDailyItem(d) {
    var q = [], c = [];
    if (Array.isArray(d)) {
      q = d.filter(function (id) { return byId.has(id); });
    } else if (d && typeof d === 'object') {
      (Array.isArray(d.q) ? d.q : []).forEach(function (id) { if (byId.has(id) && q.indexOf(id) < 0) q.push(id); });
      (Array.isArray(d.c) ? d.c : []).forEach(function (id) {
        if ((recallById.has(id) || reciteByKey.has(id)) && c.indexOf(id) < 0) c.push(id);
      });
    }
    return { q: q, c: c };
  }

  var POOL_LABEL = { quiz: 'PPT 自测', yati: '押题', xxt: '学习通', xt2: '学习通2', wrong: '错题本', star: '收藏', mixed: '综合练习' };
  function poolOfQuestion(q) {
    if (!q) return 'quiz';
    if (q.xuetong2) return 'xt2';
    if (q.xxt) return 'xxt';
    if (q.yati) return 'yati';
    return 'quiz';
  }
  function poolOfIds(ids, kind) {
    if (kind === 'wrong') return 'wrong';
    if (kind === 'star') return 'star';
    var pools = {};
    (ids || []).forEach(function (id) { pools[poolOfQuestion(byId.get(id))] = true; });
    var ks = Object.keys(pools);
    return ks.length === 1 ? ks[0] : (ks.length ? 'mixed' : 'quiz');
  }
  function sessionKeyFor(ids, kind, pool) {
    // 旧会话没有 key：按题池+题型子集推断，尽量落回它自己的池子，不串到别的专区。
    if (kind === 'exam') return 'quiz-exam';
    if (kind === 'wrong') return 'wrong';
    if (kind === 'star') return 'star';
    if (kind === 'unseen') return 'quiz-unseen';
    var allSingle = ids.length && ids.every(function (id) { var q = byId.get(id); return q && !isMulti(q); });
    var allMulti = ids.length && ids.every(function (id) { var q = byId.get(id); return q && isMulti(q); });
    if (pool === 'xt2') return allMulti ? 'xt2-multi' : 'xt2-single';
    if (pool === 'xxt') {
      var secs = {};
      ids.forEach(function (id) { var q = byId.get(id); if (q) secs[q.sec] = true; });
      var sk = Object.keys(secs);
      if (sk.length === 1 && ids.length < XXT_QUIZ.length && !allSingle && !allMulti) return 'xxt-sec-' + sk[0];
      return allSingle ? 'xxt-single' : allMulti ? 'xxt-multi' : 'xxt-all';
    }
    if (pool === 'yati') {
      var gs = {};
      ids.forEach(function (id) { var q = byId.get(id); if (q) gs[q.group || '其他'] = true; });
      var gk = Object.keys(gs);
      if (gk.length === 1 && ids.length < (YATI.quiz || []).length && !allSingle && !allMulti) return 'yati-group-' + gk[0];
      return allSingle ? 'yati-single' : allMulti ? 'yati-multi' : 'yati-all';
    }
    if (pool === 'quiz') {
      var chs = {};
      ids.forEach(function (id) { var q = byId.get(id); if (q) chs[q.ch] = true; });
      var ck = Object.keys(chs);
      if (kind === 'chapter' && ck.length === 1) return 'quiz-chapter-' + ck[0];
      return allSingle && ids.length > 20 ? 'quiz-single' : allMulti && ids.length > 5 ? 'quiz-multi' : 'quiz-all';
    }
    return pool + '-' + (kind || 'custom');
  }
  function normalizeSession(rawSes) {
    if (!rawSes || !Array.isArray(rawSes.ids)) return null;
    var ids = rawSes.ids.filter(function (id) { return byId.has(id); });
    if (!ids.length) return null;
    var kind = String(rawSes.kind || '');
    var pool = POOL_LABEL[rawSes.pool] ? rawSes.pool : poolOfIds(ids, kind);
    var ses = {
      ids: ids,
      idx: clamp(Number(rawSes.idx) || 0, 0, ids.length - 1),
      title: String(rawSes.title || '继续自测'),
      kind: kind,
      pool: pool,
      key: String(rawSes.key || sessionKeyFor(ids, kind, pool)),
      study: !!rawSes.study,
      answers: {}, answered: {}, drafts: {},
      exam: !!rawSes.exam,
      deadline: Number(rawSes.deadline) || null,
      startedAt: Number(rawSes.startedAt) || Date.now(),
      updatedAt: Number(rawSes.updatedAt) || Number(rawSes.startedAt) || Date.now()
    };
    Object.keys(rawSes.answers || {}).forEach(function (id) {
      var q = byId.get(id), a = rawSes.answers[id];
      if (!q || !a || typeof a !== 'object') return;
      var sel = normSel(a.sel);
      if (!validSel(q, sel)) return;
      ses.answers[id] = { sel: sel, correct: isCorrect(q, sel) };
      ses.answered[id] = true;
    });
    Object.keys(rawSes.drafts || {}).forEach(function (id) {
      var q2 = byId.get(id);
      if (!q2 || !Array.isArray(rawSes.drafts[id])) return;
      ses.drafts[id] = rawSes.drafts[id].map(Number).filter(function (k) { return k >= 0 && k < q2.options.length; });
    });
    return ses;
  }
  var wrongRepairPending = false;
  // 错题本成员资格以作答结果为准，不只看 inWrong 标记：旧版本/云同步整键覆盖/导入
  // 可能留下 correct=false 但 inWrong 缺失或为 false 的记录，这类题必须自动回到错题本，
  // 不能让已经答错的题从错题本里消失。连对 2 次（streak>=2 且答对）则视为已掌握移出。
  function repairRecord(r) {
    if (!r.correct && !r.inWrong) { r.inWrong = true; r.streak = 0; r.mastered = false; wrongRepairPending = true; }
    if (r.correct && r.inWrong && (r.streak || 0) >= 2) { r.inWrong = false; r.mastered = true; wrongRepairPending = true; }
    return r;
  }
  function isWrongRecord(r) { return !!(r && (r.inWrong || (!r.correct && !r.mastered))); }
  function normalizeState(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;

    if (raw.records && typeof raw.records === 'object') {
      Object.keys(raw.records).forEach(function (id) {
        var q = byId.get(id), r = raw.records[id];
        if (!q || !r || typeof r !== 'object') return;
        var sel = normSel(r.sel);
        if (!validSel(q, sel)) {
          // 老版迁移记录没有保存具体选项（sel 为空），但做过/错题标记要保留，
          // 否则一刷新进度就被清掉。
          if (Array.isArray(sel) && sel.length === 0 && (r.inWrong || r.mastered || typeof r.correct === 'boolean')) {
            s.records[id] = repairRecord({ sel: [], correct: !!r.correct, streak: clamp(Number(r.streak) || 0, 0, 2), inWrong: !!r.inWrong, mastered: !!r.mastered });
          }
          return;
        }
        s.records[id] = repairRecord({
          sel: sel, correct: isCorrect(q, sel),
          streak: clamp(Number(r.streak) || 0, 0, 2),
          inWrong: !!r.inWrong, mastered: !!r.mastered
        });
      });
    }
    if (raw.cards && typeof raw.cards === 'object') {
      Object.keys(raw.cards).forEach(function (id) {
        var c = raw.cards[id];
        if (!recallById.has(id) || !c || typeof c !== 'object') return;
        s.cards[id] = { seen: true, known: !!c.known, reviews: Math.max(0, Number(c.reviews) || 0) };
      });
    }
    if (raw.visited && typeof raw.visited === 'object') {
      Object.keys(raw.visited).forEach(function (k) {
        if (chByI.has(Number(k)) && raw.visited[k]) s.visited[Number(k)] = Number(raw.visited[k]) || true;
      });
    }
    if (chByI.has(Number(raw.lastChapter))) s.lastChapter = Number(raw.lastChapter);
    if (raw.recite && typeof raw.recite === 'object') {
      if (raw.recite.log && typeof raw.recite.log === 'object') {
        Object.keys(raw.recite.log).forEach(function (k) {
          var lr = raw.recite.log[k];
          if (!reciteByKey.has(k) || !lr || typeof lr !== 'object') return;
          s.recite.log[k] = { seen: true, known: !!lr.known, reviews: Math.max(0, Number(lr.reviews) || 0) };
        });
      }
      var rses = raw.recite.session;
      if (rses && Array.isArray(rses.ids)) {
        var rids = rses.ids.filter(function (k) { return reciteByKey.has(k); });
        if (rids.length) {
          var rorigin = (Array.isArray(rses.origin) ? rses.origin : rids).filter(function (k) { return reciteByKey.has(k); });
          s.recite.session = {
            ids: rids,
            origin: rorigin.length ? rorigin : rids.slice(),
            pos: clamp(Number(rses.pos) || 0, 0, rids.length - 1),
            revealed: false,
            missed: (Array.isArray(rses.missed) ? rses.missed : []).filter(function (k) { return rids.indexOf(k) >= 0; }),
            round: Math.max(1, Number(rses.round) || 1),
            title: String(rses.title || '背诵'),
            ch: rses.ch != null ? Number(rses.ch) : null,
            finished: !!rses.finished,
            total: Math.max(1, Number(rses.total) || rorigin.length || rids.length)
          };
        }
      }
    }
    if (Array.isArray(raw.stars)) {
      raw.stars.forEach(function (id) { if (byId.has(id) && s.stars.indexOf(id) < 0) s.stars.push(id); });
    }
    if (raw.daily && typeof raw.daily === 'object') {
      Object.keys(raw.daily).forEach(function (k) { s.daily[k] = normalizeDailyItem(raw.daily[k]); });
    }
    // 每池独立会话：sessions 按 key 存（自测/押题/学习通/学习通2 及各自单选/多选子池互不覆盖），
    // session 只是当前打开的那一组（兼容旧版/云同步）。旧版只有一个 session，按题池迁入对应 key。
    if (raw.sessions && typeof raw.sessions === 'object') {
      Object.keys(raw.sessions).forEach(function (k) {
        var one = normalizeSession(raw.sessions[k]);
        if (one) s.sessions[one.key] = one;
      });
    }
    var legacySes = normalizeSession(raw.session);
    if (legacySes) {
      var prevSes = s.sessions[legacySes.key];
      if (!prevSes || (legacySes.updatedAt || 0) >= (prevSes.updatedAt || 0)) s.sessions[legacySes.key] = legacySes;
      s.session = s.sessions[legacySes.key];
    } else if (Object.keys(s.sessions).length) {
      var latestKey = Object.keys(s.sessions).sort(function (a, b) {
        return (s.sessions[b].updatedAt || 0) - (s.sessions[a].updatedAt || 0);
      })[0];
      s.session = s.sessions[latestKey];
    }
    if (raw.recall && Array.isArray(raw.recall.ids)) {
      var rids = raw.recall.ids.filter(function (id) { return recallById.has(id); });
      if (rids.length) {
        s.recall = {
          ids: rids,
          pos: clamp(Number(raw.recall.pos) || 0, 0, rids.length),
          revealed: false,
          missed: (raw.recall.missed || []).filter(function (id) { return recallById.has(id); }),
          round: Math.max(1, Number(raw.recall.round) || 1),
          title: String(raw.recall.title || '主动回忆'),
          ch: raw.recall.ch ? Number(raw.recall.ch) : null,
          finished: !!raw.recall.finished
        };
      }
    }
    if (raw.lastGroup && Array.isArray(raw.lastGroup.ids)) {
      var gids = raw.lastGroup.ids.filter(function (id) { return byId.has(id); });
      if (gids.length) {
        var lg = { ids: gids, title: String(raw.lastGroup.title || '本组'), study: !!raw.lastGroup.study, answers: {}, key: String(raw.lastGroup.key || ''), pool: String(raw.lastGroup.pool || ''), kind: String(raw.lastGroup.kind || '') };
        Object.keys(raw.lastGroup.answers || {}).forEach(function (id) {
          var q = byId.get(id), a = raw.lastGroup.answers[id];
          if (!q || !a) return;
          var sel = normSel(a.sel);
          if (validSel(q, sel)) lg.answers[id] = { sel: sel, correct: isCorrect(q, sel) };
        });
        s.lastGroup = lg;
      }
    }
    if (raw.settings && typeof raw.settings === 'object') {
      if (['auto', 'light', 'dark'].indexOf(raw.settings.theme) >= 0) s.settings.theme = raw.settings.theme;
      if (['standard', 'large'].indexOf(raw.settings.font) >= 0) s.settings.font = raw.settings.font;
      s.settings.autoExplain = !!raw.settings.autoExplain;
    }
    return s;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? normalizeState(JSON.parse(raw)) : defaultState();
    } catch (e) { return defaultState(); }
  }
  var state = loadState();
  // 老版药理押题页只记 done / wrong；第一次打开新版时把旧的 240 题进度迁进新状态。
  (function migrateOldYaoli() {
    try {
      if (localStorage.getItem(KEY)) return;
      var raw = localStorage.getItem('yaoli-yati-v1');
      if (!raw) return;
      var old = JSON.parse(raw) || {};
      var oldDone = old.done || {}, oldWrong = old.wrong || {};
      var s = defaultState();
      (YATI.quiz || []).forEach(function (q) {
        if (oldWrong[q.id]) s.records[q.id] = { sel: [], correct: false, streak: 0, inWrong: true, mastered: false };
        else if (oldDone[q.id]) s.records[q.id] = { sel: [], correct: true, streak: 0, inWrong: false, mastered: false };
      });
      localStorage.setItem(KEY, JSON.stringify(s));
      state = s;
    } catch (e) {}
  })();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 空间不足或禁用时静默 */ }
  }
  if (wrongRepairPending) { wrongRepairPending = false; save(); }
  function applySettings() {
    document.documentElement.setAttribute('data-theme', state.settings.theme === 'auto' ? '' : state.settings.theme);
    document.body.setAttribute('data-font', state.settings.font === 'large' ? 'large' : 'standard');
  }

  // ---------- 统计 ----------
  function recordOf(id) { return state.records[id] || null; }
  function quizRollup() {
    var done = 0, good = 0;
    QUIZ.forEach(function (q) {
      var r = state.records[q.id];
      if (r) { done++; if (r.correct) good++; }
    });
    return { total: QUIZ.length, done: done, good: good, acc: done ? Math.round(good / done * 100) : null };
  }
  var WRONG_POOLS = ['quiz', 'yati', 'xxt', 'xt2'];
  function wrongInfo(pool) {
    var wrong = 0, consolidating = 0, mastered = 0;
    ALLQ.forEach(function (q) {
      if (pool && poolOfQuestion(q) !== pool) return;
      var r = state.records[q.id]; if (!r) return;
      if (isWrongRecord(r)) { if (r.correct && (r.streak || 0) >= 1) consolidating++; else wrong++; }
      if (r.mastered) mastered++;
    });
    return { wrong: wrong, consolidating: consolidating, book: wrong + consolidating, mastered: mastered };
  }
  function wrongIds(pool) {
    return ALLQ.filter(function (q) {
      return (!pool || poolOfQuestion(q) === pool) && isWrongRecord(state.records[q.id]);
    }).map(function (q) { return q.id; });
  }
  function poolWrongButton(pool) {
    var n = wrongInfo(pool).book;
    return '<button type="button" class="btn" data-act="start-wrong" data-pool="' + pool + '"' + (n ? '' : ' disabled') + '>只刷' + POOL_LABEL[pool] + '错题（' + n + '）</button>' +
      '<a class="btn ghost" href="#/wrong?pool=' + pool + '">' + POOL_LABEL[pool] + '错题本（' + n + '）</a>';
  }
  function unseenIds() { return QUIZ.filter(function (q) { return !state.records[q.id]; }).map(function (q) { return q.id; }); }
  function starIds() { return state.stars.filter(function (id) { return byId.has(id); }); }
  function chapterStats(ci) {
    var total = 0, done = 0, good = 0;
    QUIZ.forEach(function (q) {
      if (q.ch !== ci) return;
      total++;
      var r = state.records[q.id];
      if (r) { done++; if (r.correct) good++; }
    });
    return { total: total, done: done, good: good, acc: done ? Math.round(good / done * 100) : null };
  }
  function recallStats(ci) {
    var total = 0, seen = 0, known = 0;
    RECALL.forEach(function (c) {
      if (ci != null && c.ch !== ci) return;
      total++;
      var r = state.cards[c.id];
      if (r) { seen++; if (r.known) known++; }
    });
    return { total: total, seen: seen, known: known };
  }
  function reciteStats(ci) {
    var total = 0, known = 0;
    RECITE.forEach(function (c) {
      if (ci != null && c.ch !== ci) return;
      total++;
      var l = state.recite.log[c.key];
      if (l && l.known) known++;
    });
    return { total: total, known: known };
  }
  function reciteIds(ch) {
    return RECITE.filter(function (c) { return ch == null || c.ch === ch; }).map(function (c) { return c.key; });
  }
  function reciteUnknownIds() {
    return RECITE.filter(function (c) {
      var l = state.recite.log[c.key];
      return !(l && l.known);
    }).map(function (c) { return c.key; });
  }
  function visitedCount() {
    var n = 0;
    CHAPTERS.forEach(function (c) { if (state.visited[c.i]) n++; });
    return n;
  }
  function addDaily(kind, id) {
    var k = todayKey();
    var d = state.daily[k] || { q: [], c: [] };
    if (!Array.isArray(d.q)) d.q = [];
    if (!Array.isArray(d.c)) d.c = [];
    var arr = kind === 'q' ? d.q : d.c;
    if (id && arr.indexOf(id) < 0) arr.push(id);
    state.daily[k] = d;
  }
  function dayCounts(k) {
    var d = state.daily[k] || { q: [], c: [] };
    var q = Array.isArray(d.q) ? d.q.length : 0;
    var c = Array.isArray(d.c) ? d.c.length : 0;
    return { q: q, c: c, total: q + c };
  }
  function todayTotal() { return dayCounts(todayKey()).total; }
  function last7() {
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      var k = dateKey(d), dc = dayCounts(k);
      out.push({ key: k, label: '周' + '日一二三四五六'[d.getDay()], q: dc.q, c: dc.c, total: dc.total, today: i === 0 });
    }
    return out;
  }
  function streakDays() {
    var d = new Date(), n = 0;
    if (!dayCounts(dateKey(d)).total) d.setDate(d.getDate() - 1);
    while (dayCounts(dateKey(d)).total > 0) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- 作答与背诵记录 ----------
  function applyRecord(q, selected) {
    var old = state.records[q.id] || null;
    var correct = isCorrect(q, selected);
    var rec;
    if (!correct) {
      rec = { sel: selected, correct: false, streak: 0, inWrong: true, mastered: false };
    } else {
      var wasWrong = !!(old && old.inWrong);
      var streak = wasWrong ? Math.min((old.streak || 0) + 1, 2) : 0;
      rec = {
        sel: selected, correct: true, streak: streak,
        inWrong: wasWrong && streak < 2,
        mastered: (wasWrong && streak >= 2) ? true : !!(old && old.mastered)
      };
    }
    state.records[q.id] = rec;
    addDaily('q', q.id);
  }
  function gradeCurrent(sel) {
    var s = state.session; if (!s) return;
    var q = byId.get(s.ids[s.idx]); if (!q) return;
    s.answers[q.id] = { sel: sel, correct: isCorrect(q, sel) };
    s.answered[q.id] = true;
    if (s.drafts) delete s.drafts[q.id];
    if (!s.exam) applyRecord(q, sel); // 模拟考试交卷时统一记入，避免中途污染
    s.updatedAt = Date.now();
    save();
    render();
  }
  function pickOption(k) {
    var s = state.session; if (!s) return;
    var q = byId.get(s.ids[s.idx]); if (!q) return;
    if (s.study) return;
    if (s.answered[q.id]) return;
    if (!isFinite(k) || k < 0 || k >= q.options.length) return;
    if (isMulti(q)) {
      s.drafts = s.drafts || {};
      var d = s.drafts[q.id] || [];
      var at = d.indexOf(k);
      if (at >= 0) d.splice(at, 1); else d.push(k);
      s.drafts[q.id] = d;
      s.updatedAt = Date.now();
      save(); render(); return;
    }
    gradeCurrent(k);
  }
  function submitMulti() {
    var s = state.session; if (!s) return;
    var q = byId.get(s.ids[s.idx]); if (!q || !isMulti(q) || s.study || s.answered[q.id]) return;
    var d = (s.drafts && s.drafts[q.id]) || [];
    if (!d.length) { toast('先选至少一项'); return; }
    gradeCurrent(d.slice().sort(function (a, b) { return a - b; }));
  }
  function markCard(id, known) {
    var c = state.cards[id] || { seen: false, known: false, reviews: 0 };
    c.seen = true;
    c.known = !!known;
    c.reviews = (c.reviews || 0) + 1;
    state.cards[id] = c;
    addDaily('c', id);
  }

  // ---------- 会话 ----------
  function sessionAnsweredCount(s) {
    if (!s) return 0;
    return s.ids.filter(function (id) { return s.answered && s.answered[id]; }).length;
  }
  function poolSessions(pool) {
    return Object.keys(state.sessions || {}).map(function (k) { return state.sessions[k]; })
      .filter(function (x) { return x && x.ids && x.ids.length && (!pool || x.pool === pool); })
      .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
  }
  function latestPoolSession(pool) { return poolSessions(pool)[0] || null; }
  function resumeBannerHtml(pool) {
    // 专区页只显示本池的继续卡；首页（pool 为空）才列全部，每张都标明题池。
    return poolSessions(pool).map(function (s) {
      var done = sessionAnsweredCount(s);
      return '<div class="panel" style="border:3px solid #047857;background:linear-gradient(135deg,#ecfdf5,#a7f3d0);color:#022c22;margin:0 0 16px;box-shadow:0 6px 20px rgba(4,120,87,.25)">' +
        '<h2 style="margin:0 0 6px;color:#022c22">▶ 继续上次 · ' + esc(POOL_LABEL[s.pool] || s.pool) + '：' + esc(s.title) + (s.study ? ' · 背题' : '') + '</h2>' +
        '<p style="margin:0 0 12px;color:#065f46;font-weight:700">刷到第 ' + (clamp(s.idx, 0, s.ids.length - 1) + 1) + ' / ' + s.ids.length + ' 题 · 已答 ' + done + ' 题。每个题池进度分开保存，退出页面也保留，点继续接着刷，不用重刷。</p>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<button type="button" class="btn primary" style="font-size:17px;padding:12px 26px;background:#047857;color:#fff" data-act="resume" data-key="' + esc(s.key) + '">继续上次刷题 →</button>' +
        '<button type="button" class="btn ghost" data-act="restart-session" data-key="' + esc(s.key) + '">重新开始本组</button>' +
        '</div></div>';
    }).join('');
  }
  function poolList(pool) {
    if (pool === 'yati') return YATI.quiz || [];
    if (pool === 'xxt') return XXT_QUIZ;
    if (pool === 'xt2') return XT2Q;
    return QUIZ;
  }
  function poolStatText(list) {
    var done = list.filter(function (q) { return state.records[q.id]; }).length;
    var good = list.filter(function (q) { var r = state.records[q.id]; return r && r.correct; }).length;
    return '已做 ' + done + ' / ' + list.length + ' 题 · 答对 ' + good;
  }
  function kindSectionsHtml(pool, list) {
    var single = list.filter(function (q) { return !isMulti(q); });
    var multi = list.filter(function (q) { return isMulti(q); });
    function block(kind, arr, label, note) {
      return '<div class="section-title"><h2>' + label + '题（' + arr.length + '）</h2><span>' + poolStatText(arr) + note + '</span></div>' +
        '<div class="yati-jump">' +
        '<button type="button" class="hot" data-act="start-pool-kind" data-pool="' + pool + '" data-kind="' + kind + '" data-mode="order">📋 ' + label + '顺序刷<small>' + poolStatText(arr) + '</small></button>' +
        '<button type="button" data-act="start-pool-kind" data-pool="' + pool + '" data-kind="' + kind + '" data-mode="random">🎲 ' + label + '随机刷<small>打乱顺序</small></button>' +
        '<button type="button" data-act="start-pool-kind" data-pool="' + pool + '" data-kind="' + kind + '" data-mode="study">👀 ' + label + '背题<small>直接看答案解析</small></button>' +
        '</div>';
    }
    return block('single', single, '单选', '') + block('multi', multi, '多选', ' · 全对才得分');
  }
  function continuePool(pool) {
    var cur = latestPoolSession(pool);
    if (cur) { activateSession(cur); return; }
    var list = poolList(pool);
    startSession(list.map(function (q) { return q.id; }),
      (POOL_LABEL[pool] || pool) + ' · ' + list.length + ' 题顺序',
      { kind: pool === 'quiz' ? 'random' : pool, pool: pool, key: pool + '-all' });
  }
  function activateSession(s) {
    if (!s) return;
    state.sessions[s.key] = s;
    state.session = s;
    s.updatedAt = Date.now();
    save();
    go('#/practice');
  }
  function startSession(ids, title, opts) {
    opts = opts || {};
    ids = (ids || []).filter(function (id) { return byId.has(id); });
    if (!ids.length) { toast('这里还没有题'); return; }
    var pool = opts.pool || poolOfIds(ids, opts.kind);
    var key = opts.key || sessionKeyFor(ids, opts.kind, pool);
    state.sessions = state.sessions || {};
    var cur = state.sessions[key];
    // 同一子池再次点入口 = 继续该子池上次（顺序/随机/背题切换都一样），
    // 其他题池/子池的会话原样保留，绝不互相覆盖，也不再弹跨池确认。
    if (cur && cur.ids.length && !opts.fresh && opts.kind !== 'again') {
      var curSet = {};
      cur.ids.forEach(function (id) { curSet[id] = true; });
      var samePool = cur.ids.length === ids.length && ids.every(function (id) { return curSet[id]; });
      // 模拟考试重进必须续考；错题/收藏/未做题集会随作答增减，题集变了就按当前题集重建，
      // 否则新答错的题进不了正在刷的错题组、已掌握的题也退不出去。
      var sameKindPool = cur.kind === opts.kind && opts.kind === 'exam';
      if (samePool || sameKindPool) {
        if (!cur.exam) cur.study = !!opts.study;
        if (title) cur.title = title;
        activateSession(cur);
        return;
      }
      // 同 key 但题集已变化（如错题本增减）：只更新这一组，其他池不动。
    }
    // 新建会话时把以前做过的题从 records 恢复进来，并跳到第一道未做题，
    // 这样即使会话被清掉/换设备同步回来，也不用从头重刷全部。
    // 错题本/收藏/再来一遍/单题/模拟考试是故意重做，不预填。
    var prefill = !opts.noPrefill && !opts.exam && !opts.study &&
      ['wrong', 'star', 'again', 'single'].indexOf(opts.kind) < 0;
    var answers = {}, answered = {}, firstOpen = -1;
    ids.forEach(function (id, i) {
      var r = prefill ? state.records[id] : null;
      var q = byId.get(id);
      if (r && q && validSel(q, normSel(r.sel))) {
        answers[id] = { sel: normSel(r.sel), correct: isCorrect(q, normSel(r.sel)) };
        answered[id] = true;
      } else if (firstOpen < 0) firstOpen = i;
    });
    var newSes = {
      ids: ids.slice(),
      idx: opts.idx != null ? clamp(Number(opts.idx) || 0, 0, ids.length - 1)
        : (firstOpen >= 0 ? firstOpen : ids.length - 1),
      title: title || '自测',
      kind: opts.kind || 'custom',
      pool: pool,
      key: key,
      study: !!opts.study,
      answers: answers,
      answered: answered,
      drafts: {},
      exam: !!opts.exam,
      deadline: opts.exam ? Date.now() + 60 * 60 * 1000 : null,
      startedAt: Date.now(),
      updatedAt: Date.now()
    };
    state.sessions[key] = newSes;
    state.session = newSes;
    save();
    go('#/practice');
  }
  function startChapterQuiz(ci) {
    var ids = QUIZ.filter(function (q) { return q.ch === ci; }).map(function (q) { return q.id; });
    if (!ids.length) { toast('这一章还没有自测题'); return; }
    startSession(shuffle(ids), '第 ' + ci + ' 章 · ' + chByI.get(ci).tab, { kind: 'chapter', pool: 'quiz', key: 'quiz-chapter-' + ci });
  }
  function startChapterStudy(ci) {
    var ids = QUIZ.filter(function (q) { return q.ch === ci; }).map(function (q) { return q.id; });
    if (!ids.length) { toast('这一章还没有自测题'); return; }
    startSession(shuffle(ids), '第 ' + ci + ' 章 · 看答案背题', { kind: 'chapter', study: true, pool: 'quiz', key: 'quiz-chapter-' + ci });
  }
  function startWrong(pool) {
    if (WRONG_POOLS.indexOf(pool) < 0) pool = '';
    var ids = wrongIds(pool || null);
    if (!ids.length) { toast((pool ? POOL_LABEL[pool] : '') + '错题本是空的，先做几题吧'); return; }
    startSession(shuffle(ids), (pool ? POOL_LABEL[pool] + '错题本' : '错题本') + ' · 连对 2 次移出',
      { kind: 'wrong', pool: 'wrong', key: pool ? 'wrong-' + pool : 'wrong' });
  }
  function startUnseen() {
    var ids = unseenIds();
    if (!ids.length) { toast('没有未做过的题了'); return; }
    startSession(shuffle(ids), '只刷未做过的', { kind: 'unseen', pool: 'quiz', key: 'quiz-unseen' });
  }
  function startStars() {
    var ids = starIds();
    if (!ids.length) { toast('还没有收藏题目'); return; }
    startSession(ids.slice(), '收藏题目', { kind: 'star', pool: 'star', key: 'star' });
  }
  function startDiff(diff) {
    var ids = QUIZ.filter(function (q) { return q.diff === diff; }).map(function (q) { return q.id; });
    if (!ids.length) { toast('这个难度还没有题'); return; }
    startSession(shuffle(ids), DIFF_LABEL[diff] + '专项训练', { kind: 'diff', pool: 'quiz', key: 'quiz-diff-' + diff });
  }
  function startExt() {
    var ids = QUIZ.filter(isExt).map(function (q) { return q.id; });
    if (!ids.length) { toast('还没有拓展题'); return; }
    startSession(shuffle(ids), '拓展练习（超 PPT 范围 · 期末模拟不含）', { kind: 'ext', pool: 'quiz', key: 'quiz-ext' });
  }
  function startKey() {
    var ids = QUIZ.filter(isKeyQuestion).map(function (q) { return q.id; });
    startSession(shuffle(ids), '重点知识专项（核心/重点章 B/C 级）', { kind: 'key', pool: 'quiz', key: 'quiz-key' });
  }
  function startKp(kp) {
    var ids = QUIZ.filter(function (q) { return q.kp === kp; }).map(function (q) { return q.id; });
    if (!ids.length) { toast('这个知识点还没有题'); return; }
    startSession(shuffle(ids), '知识点 · ' + kp, { kind: 'kp', pool: 'quiz', key: 'quiz-kp-' + kp });
  }
  function startExam() {
    // 模拟期末：50 题，按章题量比例分层抽样，60 分钟，交卷统一判分记入；默认排除拓展题（超 PPT 范围）
    var examPool = QUIZ.filter(function (q) { return !q.ext; });
    var total = examPool.length, target = Math.min(50, total), picked = [];
    CHAPTERS.forEach(function (ch) {
      var pool = shuffle(examPool.filter(function (q) { return q.ch === ch.i; }).map(function (q) { return q.id; }));
      var n = Math.max(1, Math.round(pool.length / total * target));
      picked = picked.concat(pool.slice(0, n));
    });
    if (picked.length < target) { // 分层取整不足时从剩余非拓展题补足
      var rest = shuffle(examPool.filter(function (q) { return picked.indexOf(q.id) < 0; }).map(function (q) { return q.id; }));
      picked = picked.concat(rest.slice(0, target - picked.length));
    }
    picked = shuffle(picked).slice(0, target);
    startSession(picked, '模拟期末考试（' + picked.length + ' 题 · 60 分钟）', { kind: 'exam', exam: true, pool: 'quiz', key: 'quiz-exam' });
  }
  function finishSession() {
    var s = state.session; if (!s) return;
    if (s.exam) {
      s.ids.forEach(function (id) {
        var a = s.answers[id], q = byId.get(id);
        if (a && q) applyRecord(q, a.sel);
      });
    }
    state.lastGroup = {
      ids: s.ids.slice(), title: s.title, study: !!s.study,
      answers: s.study ? {} : s.answers, key: s.key, pool: s.pool, kind: s.kind
    };
    if (state.sessions) delete state.sessions[s.key];
    state.session = null;
    save();
    go('#/summary');
  }

  // ---------- 主动回忆 ----------
  function startRecall(opts) {
    opts = opts || {};
    var ch = opts.ch != null ? Number(opts.ch) : null;
    var list = RECALL.filter(function (c) { return ch == null || c.ch === ch; });
    var ids = list.map(function (c) { return c.id; });
    if (opts.ids) ids = opts.ids.filter(function (id) { return recallById.has(id); });
    if (!ids.length) { toast('还没有回忆卡'); return; }
    state.recall = {
      ids: ids,
      pos: 0,
      revealed: false,
      missed: [],
      round: 1,
      title: ch == null ? '全部回忆卡' : '第 ' + ch + ' 章 · ' + chByI.get(ch).tab,
      ch: ch,
      finished: false
    };
    save();
    go('#/recall');
  }
  function recallAdvance() {
    var r = state.recall; if (!r) return;
    r.pos++;
    r.revealed = false;
    if (r.pos >= r.ids.length) { r.finished = true; r.pos = r.ids.length - 1; }
    save();
    render();
  }
  function recallMark(known) {
    var r = state.recall; if (!r || r.finished) return;
    var id = r.ids[r.pos]; if (!id) return;
    if (!r.revealed) return;
    markCard(id, known);
    if (!known && r.missed.indexOf(id) < 0) r.missed.push(id);
    recallAdvance();
  }
  function recallRetry() {
    var r = state.recall; if (!r || !r.missed.length) return;
    var missed = r.missed.slice();
    state.recall = {
      ids: missed, pos: 0, revealed: false, missed: [], round: (r.round || 1) + 1,
      title: r.title + ' · 再背没过关的', ch: r.ch, finished: false
    };
    save();
    go('#/recall');
  }

  // ---------- 背诵模式 ----------
  function startRecite(ids, title, opts) {
    opts = opts || {};
    ids = (ids || []).filter(function (k) { return reciteByKey.has(k); });
    if (!ids.length) { toast('这里还没有背诵卡'); return; }
    state.recite.session = {
      ids: shuffle(ids),
      origin: ids.slice(),
      pos: 0,
      revealed: false,
      missed: [],
      round: 1,
      title: title || '背诵',
      ch: opts.ch != null ? Number(opts.ch) : null,
      finished: false,
      total: ids.length
    };
    save();
    go('#/recite');
  }
  function reciteMark(known) {
    var s = state.recite.session; if (!s || s.finished) return;
    var key = s.ids[s.pos]; if (!key || !s.revealed) return;
    var l = state.recite.log[key] || { seen: false, known: false, reviews: 0 };
    l.seen = true;
    l.known = !!known;
    l.reviews = (l.reviews || 0) + 1;
    state.recite.log[key] = l;
    addDaily('c', key);
    if (!known && s.missed.indexOf(key) < 0) s.missed.push(key);
    s.pos++;
    s.revealed = false;
    if (s.pos >= s.ids.length) {
      if (s.missed.length) {
        s.ids = s.missed.slice();
        s.missed = [];
        s.pos = 0;
        s.round = (s.round || 1) + 1;
      } else {
        s.finished = true;
        s.pos = s.ids.length - 1;
      }
    }
    save();
    render();
  }
  function reciteAgain() {
    var s = state.recite.session; if (!s) return;
    var ids = (s.origin && s.origin.length ? s.origin : s.ids).slice();
    startRecite(ids, s.title, { ch: s.ch });
  }
  function reciteToHub() {
    state.recite.session = null;
    save();
    go('#/recite');
  }

  // ---------- 路由 ----------
  function parseHash() {
    var h = (location.hash || '#/home').replace(/^#/, '');
    var qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h;
    var qs = qi >= 0 ? h.slice(qi + 1) : '';
    if (!path) path = '/home';
    return { path: path, params: new URLSearchParams(qs) };
  }
  function go(hash) {
    if (location.hash === hash) { render(); window.scrollTo(0, 0); }
    else location.hash = hash;
  }
  function setActiveNav(path) {
    var map = {
      '/home': 'home', '/learn': 'learn', '/compare': 'compare', '/quiz': 'quiz', '/practice': 'quiz', '/summary': 'quiz',
      '/wrong': 'wrong', '/report': 'report', '/recall': 'learn', '/quick': 'home', '/search': 'search',
      '/recite': 'recite', '/xuexitong': 'xxt', '/yati': 'yati', '/xuetong2': 'xuetong2',
      '/settings': 'settings'
    };
    var active = map[path] || '';
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) {
      var on = a.getAttribute('data-nav') === active;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  // ---------- 公共片段 ----------
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toast._t) clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }
  function chapterChips(active, basePath) {
    return '<nav class="ch-tabs" aria-label="章节选择">' + CHAPTERS.map(function (c) {
      return '<a class="ch-tab' + (c.i === active ? ' on' : '') + '" href="' + basePath + '?ch=' + c.i + '">' +
        '<span>' + c.i + '</span>' + esc(c.tab) + '</a>';
    }).join('') + '</nav>';
  }
  function sectionHtml(sec, ch, si) {
    var out = '<section class="kcard" id="sec-' + ch + '-' + si + '">' +
      '<div class="kcard-head"><span class="kcard-num">' + pad2(si + 1) + '</span>' +
      '<h3>' + esc(sec.title) + '</h3>' +
      (sec.tag ? '<span class="kcard-tag">' + esc(sec.tag) + '</span>' : '') + '</div>';
    if (sec.lead) out += '<p class="klead">' + esc(sec.lead) + '</p>';
    if (sec.items && sec.items.length) {
      out += '<div class="kitems">' + sec.items.map(function (it) {
        return '<div class="kitem"><div class="kitem-t">' + esc(it.t) + '</div><div class="kitem-d">' + esc(it.d) + '</div></div>';
      }).join('') + '</div>';
    }
    if (sec.bullets && sec.bullets.length) {
      out += '<ul class="kbullets">' + sec.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
    }
    if (sec.note) out += '<div class="knote"><span>一句话记住</span>' + esc(sec.note) + '</div>';
    if (sec.speaker) out += '<details class="kspeaker"><summary>这一页怎么讲 · 讲稿</summary><p>' + esc(sec.speaker) + '</p></details>';
    if (sec.source) out += '<p class="ksource">' + esc(sec.source) + '</p>';
    out += '</section>';
    return out;
  }
  function compareTable(c) {
    var rows = c.rows.map(function (r, ri) {
      return '<tr>' + r.map(function (cell, ci) {
        return ci === 0 ? '<th scope="row">' + esc(cell) + '</th>' : '<td>' + esc(cell) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="compare-wrap">' +
      '<div class="table-scroll"><table class="comparison"><thead><tr>' +
      c.cols.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (c.note ? '<p class="compare-note">' + esc(c.note) + '</p>' : '') +
      '</div>';
  }
  function qStatusText(q) {
    var r = state.records[q.id];
    if (!r) return '未做';
    if (isWrongRecord(r)) return (r.correct && r.streak) ? '待巩固 · 连对 1 次' : '错题';
    return r.correct ? '上次答对' : '上次答错';
  }

  // ---------- 学习通里的题（来自《药理学习通.docx》，独立题池） ----------
  var XXT_SEC = {};
  XXT_SECTIONS.forEach(function (sec) { XXT_SEC[sec.id] = sec; });
  function xxtRollup() {
    var done = 0, good = 0, inWrong = 0;
    XXT_QUIZ.forEach(function (q) {
      var r = state.records[q.id];
      if (!r) return;
      done++;
      if (r.correct) good++;
      if (isWrongRecord(r)) inWrong++;
    });
    return { total: XXT_QUIZ.length, done: done, good: good, inWrong: inWrong, acc: done ? Math.round(good / done * 100) : null };
  }
  function xxtSectionStats(secNo) {
    var total = 0, done = 0, good = 0;
    XXT_QUIZ.forEach(function (q) {
      if (q.sec !== secNo) return;
      total++;
      var r = state.records[q.id];
      if (r) { done++; if (r.correct) good++; }
    });
    return { total: total, done: done, acc: done ? Math.round(good / done * 100) : null };
  }
  function qChapterMeta(q) {
    if (q.xuetong2) return '学习通2 · ' + (q.type === 'multi' ? '多选题' : '单选题');
    if (q.xxt) return '学习通 · ' + (isMulti(q) ? '多选题' : '单选题') + (q.kp ? ' · ' + esc(q.kp) : '');
    return '第 ' + q.ch + ' 章 · ' + esc(chByI.get(q.ch) ? chByI.get(q.ch).tab : '') + (q.kp ? ' · ' + esc(q.kp) : '');
  }

  // ---------- 首页 ----------
  function viewHome() {
    var xr = xxtRollup();
    var backup = '<div class="panel home-backup">' +
      '<h2>数据备份</h2>' +
      '<p>做题、错题本、背诵记录和看过的章节都存在这台设备的浏览器里。换浏览器或清数据前，导出一份记录文件，之后导入就能恢复。</p>' +
      '<div class="backup-row">' +
        '<button type="button" class="btn ghost" data-act="export">导出记录</button>' +
        '<button type="button" class="btn ghost" data-act="import">导入记录</button>' +
      '</div>' +
    '</div>' +
    '<button type="button" class="reset-link" data-act="reset">重置全部进度</button>';


    return resumeBannerHtml() + StudyRoom.home({chapters:CHAPTERS,state,esc,stats:chapterStats,cards:reciteStats,
      roll:quizRollup(),wrong:wrongIds().map(function(id){var qq=byId.get(id);return qq && !qq.xxt ? qq.ch : null;}).filter(function(ch){return ch != null;}),days:last7(),
      chapter:learnDefaultChapter(),compares:COMPARE.length,
      xxt: xr.total ? {total:xr.total,sections:XXT_SECTIONS.length,done:xr.done,acc:xr.acc,inWrong:xr.inWrong} : null}) +
      '<details class="manage"><summary>学习记录与备份</summary>'+backup+'</details>' +
      '<p class="home-foot">据《药理学 · 期末考点精讲》45 页 PPT 整理 · PPT 自测题与背诵卡为照 PPT 自编，不是老师原题 · 240 押题来自医考帮题库与平时作业/测验 · 学习通 418 题来自《药理学习通.docx》 · 以本班教材和老师课件为准 · v' + VERSION + '</p>';
  }

  // ---------- 章节精讲 ----------
  function learnDefaultChapter() {
    if (chByI.has(Number(state.lastChapter))) return Number(state.lastChapter);
    return CHAPTERS.length ? CHAPTERS[0].i : 1;
  }
  function learnChapterFromParams(params) {
    var ci = Number(params.get('ch'));
    return chByI.has(ci) ? ci : learnDefaultChapter();
  }
  function viewLearn(params) {
    var ci = learnChapterFromParams(params);
    var ch = chByI.get(ci);
    if (!ch) return '<div class="empty">没有章节数据</div>';
    state.lastChapter = ci;
    if (!state.visited[ci]) state.visited[ci] = Date.now();
    save();

    var st = chapterStats(ci), rs = reciteStats(ci);
    var prev = chByI.get(ci - 1), next = chByI.get(ci + 1);
    var head = '<div class="learn-head">' +
      '<div class="learn-meta"><span class="eyebrow">第 ' + ch.i + ' 章</span><span>' + esc(ch.pages) + '</span>' +
        '<span class="seen-chip">' + icon('check') + '已看过</span></div>' +
      '<h1>' + esc(ch.title) + '</h1>' +
      '<p>' + esc(ch.intro) + '</p>' +
      '<div class="learn-actions">' +
        '<button type="button" class="btn primary" data-act="start-chapter-quiz" data-ch="' + ch.i + '">' + icon('clipboard') + '自测本章（' + st.total + ' 题）</button>' +
        '<button type="button" class="btn" data-act="recite-ch" data-ch="' + ch.i + '">' + icon('cards') + '背诵本章（' + rs.total + ' 张）</button>' +
        '<button type="button" class="btn ghost" data-act="start-chapter-study" data-ch="' + ch.i + '">看答案背题</button>' +
        '<button type="button" class="btn ghost" data-act="print">打印本章</button>' +
      '</div>' +
    '</div>';

    var cards = ch.sections.map(function (sec, si) { return sectionHtml(sec, ci, si); }).join('');
    var traps = ch.traps && ch.traps.length
      ? '<div class="trap-box"><div class="trap-title">易错提醒</div><ul>' + ch.traps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>'
      : '';
    var foot = '<div class="chapter-foot-nav">' +
      (prev ? '<a class="btn ghost" href="#/learn?ch=' + prev.i + '">' + icon('left') + '第 ' + prev.i + ' 章 · ' + esc(prev.tab) + '</a>' : '<span></span>') +
      (next ? '<a class="btn ghost" href="#/learn?ch=' + next.i + '">第 ' + next.i + ' 章 · ' + esc(next.tab) + icon('right') + '</a>'
            : '<a class="btn ghost" href="#/quick">去考前速查' + icon('right') + '</a>') +
    '</div>';

    return '<div class="page-head compact"><h1 class="sr-h">章节精讲</h1></div>' +
      chapterChips(ci, '#/learn') + head +
      '<div class="kcard-list">' + cards + '</div>' + traps + foot;
  }

  // ---------- 对比速记 ----------
  function viewCompare(params) {
    var id = params.get('id');
    var c = compareById.get(id) || COMPARE[0];
    if (!c) return '<div class="empty">还没有对比表</div>';
    var idx = COMPARE.findIndex(function (x) { return x.id === c.id; });
    var prev = COMPARE[idx - 1], next = COMPARE[idx + 1];
    var selector = '<div class="compare-grid" role="list">' + COMPARE.map(function (x) {
      return '<a role="listitem" class="compare-card' + (x.id === c.id ? ' on' : '') + '" href="#/compare?id=' + encodeURIComponent(x.id) + '">' +
        '<span class="cc-ch">第 ' + x.ch + ' 章</span><b>' + esc(x.title) + '</b>' +
        (x.tag ? '<small>' + esc(x.tag) + '</small>' : '') + '</a>';
    }).join('') + '</div>';

    var head = '<div class="page-head"><span class="eyebrow">对比速记</span><h1>' + esc(c.title) + '</h1>' +
      '<p>成对记比单条背省力。选中一张表，左右或上下对照看。' + (c.tag ? '（' + esc(c.tag) + '）' : '') + '</p></div>';
    var detail = '<section class="compare-detail">' +
      '<div class="compare-detail-head"><a class="btn ghost small" href="#/learn?ch=' + c.ch + '">去看第 ' + c.ch + ' 章精讲</a>' +
      '<div class="compare-nav">' +
        (prev ? '<a class="btn ghost small" href="#/compare?id=' + encodeURIComponent(prev.id) + '">' + icon('left') + '上一组</a>' : '') +
        (next ? '<a class="btn ghost small" href="#/compare?id=' + encodeURIComponent(next.id) + '">下一组' + icon('right') + '</a>' : '') +
      '</div></div>' +
      compareTable(c) + '</section>';

    return head + selector + detail + '<p class="home-foot">共 ' + COMPARE.length + ' 组对比 · 内容据复习 PPT 整理</p>';
  }

  // ---------- 自测中心 ----------
  function viewQuizHub() {
    var roll = quizRollup(), w = wrongInfo(), unseen = unseenIds().length, stars = starIds().length;
    var head = '<div class="page-head"><span class="eyebrow">PPT 自测</span><h1>拿自编题检查自己</h1>' +
      '<p>这里 ' + QUIZ.length + ' 道题全部照《药理学 · 期末考点精讲》45 页 PPT 编写，用来检查检索和易混点，<b>不是老师题库或原题</b>。含单选与多选（全对才对），每题标注章节、知识点与难度、带解析。240 道押题在押题专区另计；<a href="#/xuexitong"><b>学习通里的题 ' + XXT_QUIZ.length + ' 道</b></a>在「学习通」专区单独刷、单独计进度。</p></div>';
    var panel = '<div class="progress-card">' +
      '<div class="stats-row">' +
        '<div class="stat"><b>' + QUIZ.length + '</b><span>自测题</span></div>' +
        '<div class="stat"><b>' + roll.done + '</b><span>已做</span></div>' +
        '<div class="stat"><b>' + (roll.done ? roll.acc + '%' : '—') + '</b><span>正确率</span></div>' +
        '<div class="stat"><b>' + w.book + '</b><span>错题本</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + (roll.total ? Math.round(roll.done / roll.total * 100) : 0) + '%"></i></div>' +
      '<div class="bar-label">未做 ' + unseen + ' 题 · 收藏 ' + stars + ' 题 · 连对 2 次自动移出错题本</div>' +
    '</div>';
    var diffCount = { A: 0, B: 0, C: 0 };
    QUIZ.forEach(function (q) { if (diffCount[q.diff] != null) diffCount[q.diff]++; });
    var keyCount = QUIZ.filter(isKeyQuestion).length;
    var actions = '<div class="quiz-actions">' +
      '<button type="button" class="btn primary" style="background:#047857;color:#fff;font-weight:800" data-act="continue-pool" data-pool="quiz">▶ 继续上次刷题（PPT 自测 · ' + poolStatText(QUIZ) + '）</button>' +
      '<button type="button" class="btn primary" data-act="start-all">' + icon('play') + '全章节随机练习（' + QUIZ.length + ' 题）</button>' +
      '<button type="button" class="btn" data-act="start-exam">' + icon('clipboard') + '模拟期末考试（50 题 · 60 分钟 · 只考 PPT 自测）</button>' +
      '<a class="btn" href="#/xuexitong">学习通里的题（' + XXT_QUIZ.length + ' 道）</a>' +
      YATI_BANNER + XT2_BANNER +
      (QUIZ.filter(isExt).length ? '<button type="button" class="btn" data-act="start-ext">拓展练习（' + QUIZ.filter(isExt).length + ' 题 · 超 PPT 范围）</button>' : '') +
      '<button type="button" class="btn" data-act="start-key">重点知识专项（' + keyCount + '）</button>' +
      '<button type="button" class="btn" data-act="start-unseen"' + (unseen ? '' : ' disabled') + '>只刷未做过的（' + unseen + '）</button>' +
      poolWrongButton('quiz') +
      '<button type="button" class="btn" data-act="start-wrong"' + (w.book ? '' : ' disabled') + '>只刷全部错题（' + w.book + '）</button>' +
      '<button type="button" class="btn" data-act="start-star"' + (stars ? '' : ' disabled') + '>刷收藏（' + stars + '）</button>' +
    '</div>' +
    '<div class="section-title"><h2>按难度专项</h2><span>A 基础记忆 · B 理解应用 · C 综合分析</span></div>' +
    '<div class="quiz-actions">' +
      '<button type="button" class="btn" data-act="start-diff" data-diff="A">A 基础记忆（' + diffCount.A + '）</button>' +
      '<button type="button" class="btn" data-act="start-diff" data-diff="B">B 理解应用（' + diffCount.B + '）</button>' +
      '<button type="button" class="btn" data-act="start-diff" data-diff="C">C 综合分析（' + diffCount.C + '）</button>' +
    '</div>' +
    '<div class="section-title"><h2>按知识点刷</h2><span>选一个二级知识点集中练</span></div>' +
    '<div class="quiz-actions kp-picker">' +
      '<select id="kp-select" class="kp-select" aria-label="选择知识点">' +
      kpStats().sort(function (a, b) { return (a.ch - b.ch) || a.kp.localeCompare(b.kp, 'zh'); }).map(function (x) {
        return '<option value="' + esc(x.kp) + '">第 ' + x.ch + ' 章 · ' + esc(x.kp) + '（' + x.total + ' 题' + (x.done ? ' · 已做 ' + x.done : '') + '）</option>';
      }).join('') + '</select>' +
      '<button type="button" class="btn" data-act="start-kp">开始刷这个知识点</button>' +
    '</div>';
    var rows = CHAPTERS.map(function (ch) {
      var st = chapterStats(ch.i);
      var weak = weakKps(ch.i, 2);
      return '<div class="quiz-ch-row">' +
        '<a class="quiz-ch-main" href="#/learn?ch=' + ch.i + '"><span class="ch-num">' + pad2(ch.i) + '</span>' +
          '<span class="ch-main"><span class="ch-name">' + esc(ch.title) + '</span>' +
          '<span class="ch-bar"><i style="width:' + (st.total ? Math.round(st.done / st.total * 100) : 0) + '%"></i></span>' +
          '<span class="ch-meta">已完成 ' + st.done + '/' + st.total + ' 题' + (st.done ? ' · 正确率 ' + st.acc + '%' : '') +
          (weak.length ? ' · 薄弱知识点：' + weak.map(function (x) { return esc(x.kp); }).join('、') : '') + '</span></span></a>' +
        '<div class="quiz-ch-actions">' +
          (st.total ? '<button type="button" class="btn small primary" data-act="start-chapter-quiz" data-ch="' + ch.i + '">自测</button>' : '') +
          (st.total ? '<button type="button" class="btn small" data-act="start-chapter-study" data-ch="' + ch.i + '">背选择题</button>' : '') +
        '</div>' +
      '</div>';
    }).join('');
    return head + resumeBannerHtml('quiz') + panel + actions + kindSectionsHtml('quiz', QUIZ) + '<div class="section-title"><h2>按章节</h2><span>想先补哪章就点哪章</span></div>' +
      '<div class="quiz-ch-list">' + rows + '</div>';
  }

  var explainState = null; // {qid, open} 本题解析展开状态，换题重置（刷题默认收起，背题默认展开）

  // ---------- 解析排版（四段式：正确答案/核心机制/逐项分析/记忆点） ----------
  function parseExplanation(text) {
    var lines = String(text || '').split(/\n+/).map(function (t) { return t.trim(); }).filter(Boolean);
    var known = ['正确答案', '核心机制', '逐项分析', '记忆点', '版本提示', '解析', '押题理由', '来源'];
    var secs = [];
    var cur = null;
    lines.forEach(function (line) {
      var m = line.match(/^([^：:。]{1,14})[：:]\s*(.*)$/);
      var title = null;
      if (m) {
        for (var i = 0; i < known.length; i++) {
          if (m[1].indexOf(known[i]) === 0) { title = m[1]; break; }
        }
      }
      if (title) {
        cur = { title: title, body: m[2] };
        secs.push(cur);
      } else if (cur) {
        cur.body += (cur.body ? '\n' : '') + line;
      } else {
        cur = { title: '解析', body: line };
        secs.push(cur);
      }
    });
    return secs;
  }
  function explanationHtml(q) {
    return '<div class="explain-body">' + parseExplanation(q.explain).map(function (s) {
      if (s.title.indexOf('正确答案') === 0) {
        return '<div class="ans-chip">正确答案 · ' + esc(s.body) + '</div>';
      }
      var warn = s.title.indexOf('版本提示') === 0;
      return '<div class="ex-sec' + (warn ? ' warn' : '') + '"><div class="ex-h">' + esc(s.title) + '</div>' +
        '<div class="ex-b">' + esc(s.body) + '</div></div>';
    }).join('') + '</div>';
  }

  // ---------- 自测进行页 ----------
  function viewQuiz() {
    var s = state.session;
    if (!s || !s.ids.length) return '';
    s.idx = clamp(s.idx, 0, s.ids.length - 1);
    var total = s.ids.length;
    var q = byId.get(s.ids[s.idx]);
    if (!q) return '';
    var study = !!s.study;
    var ans = s.answers[q.id] || null;
    var answered = !!s.answered[q.id] && !!ans;
    var show = study || answered;
    var star = state.stars.indexOf(q.id) >= 0;
    var answeredCount = 0;
    s.ids.forEach(function (id) { if (s.answered[id]) answeredCount++; });

    var exam = !!s.exam;
    var reveal = show && !exam; // 模拟考试交卷前不显示对错与解析
    var draft = (s.drafts && s.drafts[q.id]) || [];
    var correctSet = answerSet(q), pickedSet = ans ? selSet(ans.sel) : draft;
    var opts = q.options.map(function (text, k) {
      var cls = 'opt';
      if (reveal) {
        if (correctSet.indexOf(k) >= 0) cls += ' correct';
        else if (!study && pickedSet.indexOf(k) >= 0) cls += ' wrong';
        if (!study && pickedSet.indexOf(k) >= 0) cls += ' picked';
      } else if (pickedSet.indexOf(k) >= 0) {
        cls += ' picked draft';
      }
      return '<button type="button" class="' + cls + '" data-act="opt" data-k="' + k + '"' +
        ((study || answered) ? ' disabled' : '') + '>' +
        '<span class="opt-key">' + letter(k) + '</span><span class="opt-text">' + esc(text) + '</span></button>';
    }).join('');

    var banner = '';
    if (study) {
      banner = '<div class="result-banner ok"><span class="rb-icon">✓</span><div>正确答案：' + lettersOf(q.answer) +
        '<span class="rb-sub">背题模式 · 直接看答案和解析' + '，不记入做题记录</span></div></div>';
    } else if (answered && !exam) {
      banner = '<div class="result-banner ' + (ans.correct ? 'ok' : 'bad') + '">' +
        '<span class="rb-icon">' + (ans.correct ? '✓' : '×') + '</span><div>' + (ans.correct ? '回答正确' : '回答不正确') +
        '<span class="rb-sub">正确答案：' + lettersOf(q.answer) + '　你的选择：' + lettersOf(ans.sel) + '　本题首次作答已记分</span></div></div>';
    } else if (answered && exam) {
      banner = '<div class="result-banner"><span class="rb-icon">✓</span><div>已作答<span class="rb-sub">模拟考试交卷后统一判分并显示解析</span></div></div>';
    }
    var multiBar = '';
    if (isMulti(q) && !study && !answered) {
      multiBar = '<div class="multi-bar"><span>多选题：点选所有正确项，全对才得分（已选 ' + draft.length + ' 项）</span>' +
        '<button type="button" class="btn small primary" data-act="submit-multi"' + (draft.length ? '' : ' disabled') + '>提交答案</button></div>';
    }
    var examLeft = '';
    if (exam && s.deadline) {
      var mins = Math.max(0, Math.ceil((s.deadline - Date.now()) / 60000));
      examLeft = '<span>剩余约 ' + mins + ' 分钟</span>';
    }

    var qType = TYPE_LABEL[q.type] || (isMulti(q) ? '多选题' : '单选题');
    return '<div class="practice-top">' +
        '<button type="button" class="p-back" data-act="to-home">' + icon('left') + '首页</button>' +
        '<div class="p-title">' + esc(s.title) + '</div>' +
        '<button type="button" class="p-sheet" data-act="sheet">' + icon('list') + '题号 ' + (s.idx + 1) + '/' + total + '</button>' +
      '</div>' +
      '<div class="progress"><i style="width:' + Math.round((s.idx + 1) / total * 100) + '%"></i></div>' +
      '<div class="p-meta"><span>第 ' + (s.idx + 1) + ' / ' + total + ' 题</span>' + examLeft + '<span>已答 ' + answeredCount + ' / ' + total + '</span></div>' +
      (exam ? '' : '<div class="mode-row">' +
        '<div class="seg mode-seg" role="group" aria-label="练习模式">' +
          '<button type="button" class="' + (study ? '' : 'on') + '" data-act="mode-quiz" aria-pressed="' + (!study) + '">刷题</button>' +
          '<button type="button" class="' + (study ? 'on' : '') + '" data-act="mode-study" aria-pressed="' + study + '">背题</button>' +
        '</div>' +
        '<span class="mode-hint">' + (study ? '直接显示答案，不记入做题记录' : '每题首次作答记分，选完直接判分，需要时点讲解看解析') + '</span>' +
      '</div>') +
      '<article class="qcard" data-qid="' + q.id + '">' +
        '<div class="q-head">' +
          (q.xxt ? '<span class="q-tag xxt-tag">学习通题</span>' : '') +
          '<span class="q-tag">' + qType + '</span>' +
          (q.diff ? '<span class="q-tag diff">' + esc(DIFF_LABEL[q.diff] || q.diff) + '</span>' : '') +
          (q.ext ? '<span class="q-tag ext">拓展</span>' : '') +
          '<span class="q-chapter">' + qChapterMeta(q) + '</span>' +
          '<span class="q-tools">' +
            '<button type="button" class="q-tool' + (star ? ' on' : '') + '" data-act="star" aria-pressed="' + star + '">' +
              icon('star') + (star ? '已收藏' : '收藏') + '</button>' +
          '</span>' +
        '</div>' +
        '<div class="q-stem">' + esc(q.q) + '</div>' +
        '<p class="q-hint">' + (study ? ('背题模式：先自己答，再看下面的答案和解析') : (answered ? '本题已作答；想再练一遍，可在下一题结束后重刷本组' : (isMulti(q) ? '多选题：选完点「提交答案」，全对才得分' : '点选项直接判分 · 键盘 1–5 也能选'))) + '</p>' +
        '<div class="options">' + opts + '</div>' +
        multiBar +
        banner +
        (reveal ? '<details class="explain"' + ((explainState && explainState.qid === q.id ? explainState.open : (study || state.settings.autoExplain)) ? ' open' : '') + '><summary data-act="toggle-explain" data-id="' + q.id + '"><span class="dot"></span>讲解</summary>' + explanationHtml(q) + '</details>' : '') +
        (reveal ? (q.xuetong2 ? '<p class="q-source">学习通2 · ' + (q.type === 'multi' ? '多选题' : '单选题') + ' · 答案按学习通教师批阅逐题核对，解析为本站根据批阅答案整理</p>' : q.xxt ? '<p class="q-source">学习通题 · 来源：学习通《药理学习通.docx》' + (q.kp ? ' · ' + esc(q.kp) : '') + ' · 答案按原文档录入，解析为本站根据原答案整理，以老师课件为准</p>' : (q.yati ? '<p class="q-source">押题 · 来源：' + esc(q.source || '医考帮题库') + ' · 第 ' + q.ch + ' 章' + (q.kp ? ' · ' + esc(q.kp) : '') + '</p>' : '<p class="q-source">PPT 自编题 · 第 ' + q.ch + ' 章' + (q.kp ? ' · 知识点：' + esc(q.kp) : '') + (q.focus ? ' · 考查：' + esc(q.focus) : '') + ' · 非老师原题</p>')) : '') +
      '</article>' +
      '<div class="p-nav">' +
        '<button type="button" class="btn ghost" data-act="prev"' + (s.idx === 0 ? ' disabled' : '') + '>上一题</button>' +
        (study
          ? '<button type="button" class="btn primary" data-act="next">' + (s.idx === total - 1 ? '背完本组' : '下一题') + '</button>'
          : '<button type="button" class="btn primary" data-act="next">' + (s.idx === total - 1 ? '完成本组' : '下一题') + '</button>') +
      '</div>';
  }

  // ---------- 本组小结 ----------
  function viewSummary() {
    var g = state.lastGroup;
    if (!g || !g.ids.length) {
      return '<div class="empty"><div class="empty-ico">' + icon('clipboard') + '</div><h2>还没有本组记录</h2><p>去做一组自测，结束后这里会给出小结。</p><a class="btn primary" href="#/quiz">去自测</a></div>';
    }
    var total = g.ids.length;
    if (g.study) {
      return '<div class="page-head"><span class="eyebrow">本组小结</span><h1>这一组背完了</h1><p>' + esc(g.title) + ' · 共 ' + total + ' 题</p></div>' +
        '<div class="done-card"><div class="done-ring" style="--p:100"><b>✓<small>背完</small></b></div>' +
        '<h2>趁热做一遍，看看记住了多少</h2><p>背题不记入做题记录，放心点『开始刷这一组』。</p>' +
        '<div class="done-stats"><div><b>' + total + '</b><span>本组题数</span></div><div><b>' + state.stars.length + '</b><span>已收藏</span></div><div><b>' + wrongInfo().book + '</b><span>错题本</span></div></div>' +
        '<div class="done-actions"><button type="button" class="btn primary" data-act="summary-quiz">开始刷这一组</button>' +
        '<button type="button" class="btn ghost" data-act="summary-again">再背一遍</button>' +
        '<button type="button" class="btn ghost" data-act="to-home">返回首页</button></div></div>';
    }
    var good = 0, bad = 0, none = 0, badIds = [];
    g.ids.forEach(function (id) {
      var a = g.answers[id];
      if (!a) none++;
      else if (a.correct) good++;
      else { bad++; badIds.push(id); }
    });
    var pct = total ? Math.round(good / total * 100) : 0;
    var isExam = /模拟期末考试/.test(g.title || '');
    return '<div class="page-head"><span class="eyebrow">本组小结</span><h1>' + (bad === 0 && none === 0 ? '全对，漂亮。' : '这一组结束了') + '</h1><p>' + esc(g.title) + ' · 共 ' + total + ' 题</p></div>' +
      '<div class="done-card"><div class="done-ring" style="--p:' + pct + '"><b>' + pct + '<small>正确率</small></b></div>' +
      '<h2>' + (isExam ? '模拟期末成绩：答对 ' + good + ' / ' + total + ' 题' : (bad === 0 && none === 0 ? '全部答对' : '把错的那几道再过一遍')) + '</h2>' +
      '<p>' + esc(g.title) + ' · 正确率（答对 ' + good + ' / ' + total + '）</p>' +
      '<div class="done-stats"><div><b>' + good + '</b><span>答对</span></div><div><b>' + bad + '</b><span>答错</span></div><div><b>' + none + '</b><span>未答</span></div></div>' +
      '<div class="done-actions">' +
        '<button type="button" class="btn primary" data-act="summary-wrong"' + (badIds.length ? '' : ' disabled') + '>只重刷本组错题（' + badIds.length + '）</button>' +
        '<button type="button" class="btn ghost" data-act="summary-again">再刷一遍本组</button>' +
        '<button type="button" class="btn ghost" data-act="to-home">返回首页</button>' +
      '</div></div>';
  }

  // ---------- 错题本 / 收藏 ----------
  function viewWrong(params) {
    var tab = params.get('tab') === 'star' ? 'star' : 'wrong';
    var pool = WRONG_POOLS.indexOf(params.get('pool')) >= 0 ? params.get('pool') : '';
    var w = wrongInfo(), wp = wrongInfo(pool || null);
    var list = tab === 'star'
      ? ALLQ.filter(function (q) { return state.stars.indexOf(q.id) >= 0; })
      : ALLQ.filter(function (q) { return (!pool || poolOfQuestion(q) === pool) && isWrongRecord(state.records[q.id]); });
    var tabs = '<div class="seg tabs" role="tablist">' +
      '<a role="tab" aria-selected="' + (tab === 'wrong') + '" class="' + (tab === 'wrong' ? 'on' : '') + '" href="#/wrong">错题本（' + w.book + '）</a>' +
      '<a role="tab" aria-selected="' + (tab === 'star') + '" class="' + (tab === 'star' ? 'on' : '') + '" href="#/wrong?tab=star">收藏（' + starIds().length + '）</a>' +
    '</div>';
    var head = '<div class="page-head"><span class="eyebrow">错题本</span><h1>答错的，集中再过一遍</h1>' +
      '<p>四个题池答错都自动进这里：PPT 自测、押题、学习通、学习通2。之后每答对一次记连对 1 次，连对 2 次自动移出；再答错又会回来。背题模式不记入。可以用下面按来源池筛选，只刷某一个池的错题。</p></div>';
    var poolTabs = '', actions = '';
    if (tab === 'wrong') {
      poolTabs = '<div class="seg tabs" role="tablist" aria-label="按来源题池筛选" style="display:flex;flex-wrap:wrap;max-width:100%">' +
        '<a role="tab" aria-selected="' + (!pool) + '" class="' + (!pool ? 'on' : '') + '" href="#/wrong">全部（' + w.book + '）</a>' +
        WRONG_POOLS.map(function (p) {
          return '<a role="tab" aria-selected="' + (pool === p) + '" class="' + (pool === p ? 'on' : '') + '" href="#/wrong?pool=' + p + '">' + POOL_LABEL[p] + '（' + wrongInfo(p).book + '）</a>';
        }).join('') + '</div>';
      actions = '<div class="quiz-actions">' +
        '<button type="button" class="btn primary" data-act="start-wrong" data-pool="' + pool + '"' + (wp.book ? '' : ' disabled') + '>只刷' + (pool ? POOL_LABEL[pool] : '全部') + '错题（' + wp.book + '）</button>' +
        '<span class="stat-inline">' + (pool ? POOL_LABEL[pool] + '：' : '全部：') + '错题 ' + wp.wrong + ' · 待巩固 ' + wp.consolidating + ' · 已掌握 ' + wp.mastered + '</span>' +
      '</div>';
    } else {
      actions = '<div class="quiz-actions">' +
        '<button type="button" class="btn primary" data-act="start-star"' + (list.length ? '' : ' disabled') + '>刷收藏（' + list.length + '）</button>' +
      '</div>';
    }
    var items = list.length
      ? list.map(function (q) {
          var meta = POOL_LABEL[poolOfQuestion(q)] + ' · ' + (isMulti(q) ? '多选题' : '单选题') +
            (q.xxt && q.kp ? ' · ' + esc(q.kp) : (q.ch ? ' · 第 ' + q.ch + ' 章' : '')) + ' · ' + qStatusText(q);
          return '<button type="button" class="wrong-item" data-act="start-one" data-id="' + q.id + '">' +
            '<span class="wi-main"><span class="wi-meta">' + meta + '</span>' +
            '<span class="wi-stem">' + esc(q.q) + '</span></span>' +
            '<span class="wi-go">' + icon('right') + '</span></button>';
        }).join('')
      : '<div class="empty small">' + (tab === 'star' ? '还没有收藏题目。做题时点一下右上角的『收藏』。' : ((pool ? POOL_LABEL[pool] : '') + '错题本是空的。在 PPT 自测、押题、学习通或学习通2 里答错的题会自动进来（背题不记）。')) + '</div>';
    return head + resumeBannerHtml(tab) + tabs + poolTabs + actions + '<div class="wrong-list">' + items + '</div>' +
      '<p class="home-foot">错题按每题最近一次作答维护 · PPT 自测 + 押题 + 学习通 + 学习通2 共用一个错题本，可按来源池筛选单独刷</p>';
  }

  // ---------- 主动回忆页 ----------
  function viewRecall() {
    var r = state.recall;
    if (!r || !r.ids.length) {
      return '<div class="page-head"><span class="eyebrow">主动回忆</span><h1>先自己说，再翻面</h1>' +
        '<p>看题面，合上书在脑子里说一遍答案，再点『显示答案』。说不出来的就点『没记住』，这一轮结束后会再出现。</p></div>' +
        '<div class="recall-empty">' +
          '<button type="button" class="btn primary" data-act="start-recall-all">' + icon('cards') + '背全部回忆卡（' + RECALL.length + ' 张）</button>' +
          '<div class="ch-tabs wrap">' + CHAPTERS.map(function (c) {
            return '<button type="button" class="ch-tab" data-act="start-chapter-recall" data-ch="' + c.i + '">第 ' + c.i + ' 章 · ' + esc(c.tab) + '</button>';
          }).join('') + '</div>' +
        '</div>';
    }
    if (r.finished) {
      var missedN = r.missed.length;
      return '<div class="page-head"><span class="eyebrow">主动回忆</span><h1>' + (missedN ? '这一轮背完了，还有 ' + missedN + ' 张没过关' : '这一轮全记住了') + '</h1>' +
        '<p>' + esc(r.title) + ' · 第 ' + (r.round || 1) + ' 轮 · 共 ' + r.ids.length + ' 张</p></div>' +
        '<div class="done-card"><div class="done-ring" style="--p:' + (missedN ? Math.round((r.ids.length - missedN) / r.ids.length * 100) : 100) + '">' +
        '<b>' + (missedN ? '↻' : '✓') + '<small>' + (missedN ? '再背' : '过关') + '</small></b></div>' +
        '<h2>' + (missedN ? '把没记住的再过一遍' : '这一组拿下了') + '</h2>' +
        '<p>' + (missedN ? '刚才没记住的卡会在下一轮重新出现，直到你点『记住了』。' : '想换个章节，就回首页点『背诵』。') + '</p>' +
        (missedN ? '<div class="done-actions"><button type="button" class="btn primary" data-act="recall-retry">再背没记住的 ' + missedN + ' 张</button>' +
          '<button type="button" class="btn ghost" data-act="to-home">返回首页</button></div>'
          : '<div class="done-actions"><button type="button" class="btn primary" data-act="to-home">返回首页</button>' +
            '<button type="button" class="btn ghost" data-act="start-recall-all">背全部</button></div>') +
        '</div>';
    }
    var card = recallById.get(r.ids[r.pos]);
    if (!card) return '';
    var seen = state.cards[card.id];
    var known = seen && seen.known;
    return '<div class="recall-top"><button type="button" class="p-back" data-act="to-home">' + icon('left') + '首页</button>' +
      '<div class="p-title">' + esc(r.title) + '</div><span class="recall-round">第 ' + (r.round || 1) + ' 轮</span></div>' +
      '<div class="progress"><i style="width:' + Math.round((r.pos + (r.revealed ? 0.5 : 0)) / r.ids.length * 100) + '%"></i></div>' +
      '<div class="p-meta"><span>第 ' + (r.pos + 1) + ' / ' + r.ids.length + ' 张</span><span>' + (known ? '之前记住过' : seen ? '再确认一下' : '第一次见') + '</span></div>' +
      '<article class="recall-card">' +
        '<div class="recall-meta"><span class="q-tag">回忆卡</span><span class="q-chapter">第 ' + card.ch + ' 章 · ' + esc(chByI.get(card.ch) ? chByI.get(card.ch).title : '') + '</span></div>' +
        '<div class="recall-q">' + esc(card.q) + '</div>' +
        '<p class="recall-hint">先在心里把答案说完整，再翻面。</p>' +
        (r.revealed
          ? '<div class="recall-a"><div class="recall-a-label">参考答案</div>' + esc(card.a) + '</div>'
          : '<div class="recall-cover" aria-hidden="true"><span>答案先盖住</span></div>') +
        (r.revealed
          ? '<div class="recall-actions">' +
              '<button type="button" class="btn primary" data-act="recall-known">' + icon('check') + '记住了</button>' +
              '<button type="button" class="btn ghost" data-act="recall-missed">没记住，待会儿再来</button>' +
            '</div>'
          : '<div class="recall-actions"><button type="button" class="btn primary" data-act="recall-reveal">显示答案</button></div>') +
      '</article>' +
      '<p class="q-source">空格键：显示答案 · 之后 1 = 记住了，2 = 没记住</p>';
  }

  // ---------- 背诵模式页 ----------
  function viewRecite() {
    var s = state.recite.session;
    if (s && s.ids && s.ids.length && !s.finished) {
      var card = reciteByKey.get(s.ids[s.pos]);
      if (!card) return '<div class="empty"><h2>这张卡找不到了</h2><p>可能换过版本，回背诵首页换一组吧。</p><button type="button" class="btn primary" data-act="recite-hub">回背诵首页</button></div>';
      var l = state.recite.log[card.key];
      var prev = l ? (l.known ? '上次记住了' : '上次没记住') : '第一次背';
      var ch = chByI.get(card.ch);
      return '<div class="recall-top"><button type="button" class="p-back" data-act="recite-hub">' + icon('left') + '背诵</button>' +
        '<div class="p-title">' + esc(s.title) + '</div><span class="recall-round">第 ' + (s.round || 1) + ' 轮</span></div>' +
        '<div class="progress"><i style="width:' + Math.round((s.pos + (s.revealed ? 0.5 : 0)) / s.ids.length * 100) + '%"></i></div>' +
        '<div class="p-meta"><span>第 ' + (s.pos + 1) + ' / ' + s.ids.length + ' 张' + (s.missed.length ? ' · 本轮待重来 ' + s.missed.length + ' 张' : '') + '</span><span>' + prev + '</span></div>' +
        '<article class="recall-card">' +
          '<div class="recall-meta"><span class="q-tag">' + esc(card.kind) + '</span><span class="q-chapter">第 ' + card.ch + ' 章 · ' + esc(ch ? ch.title : '') + '</span></div>' +
          '<div class="recall-q">' + esc(card.front) + '</div>' +
          '<p class="recall-hint">' + (card.sub ? esc(card.sub) : '先在心里把答案说完整，再翻面。') + '</p>' +
          (s.revealed
            ? '<div class="recall-a recite-a"><div class="recall-a-label">答案</div>' + esc(card.back) + '</div>'
            : '<div class="recall-cover" aria-hidden="true"><span>答案先盖住</span></div>') +
          (s.revealed
            ? '<div class="recall-actions">' +
                '<button type="button" class="btn primary" data-act="recite-known">' + icon('check') + '记住了</button>' +
                '<button type="button" class="btn ghost" data-act="recite-missed">没记住，待会儿再来</button>' +
              '</div>'
            : '<div class="recall-actions"><button type="button" class="btn primary" data-act="recite-reveal">显示答案</button></div>') +
        '</article>' +
        '<p class="q-source">空格键：显示答案 · 之后 1 = 记住了，2 = 没记住</p>';
    }
    if (s && s.finished) {
      var roundN = s.round || 1;
      return '<div class="page-head"><span class="eyebrow">背诵模式</span><h1>' + (roundN > 1 ? '这几轮终于全记住了' : '这一组全记住了') + '</h1>' +
        '<p>' + esc(s.title) + ' · 共 ' + s.total + ' 张 · 用了 ' + roundN + ' 轮</p></div>' +
        '<div class="done-card"><div class="done-ring" style="--p:100"><b>✓<small>过关</small></b></div>' +
        '<h2>这一组拿下了</h2><p>' + (roundN > 1 ? '没记住的都在后一轮再过了一遍，最后都点了『记住了』。' : '一轮就全记住了。') + '</p>' +
        '<div class="done-stats"><div><b>' + s.total + '</b><span>本组张数</span></div><div><b>' + roundN + '</b><span>轮数</span></div><div><b>' + reciteStats(null).known + '</b><span>累计记住</span></div></div>' +
        '<div class="done-actions"><button type="button" class="btn primary" data-act="recite-again">再背一遍</button>' +
        '<button type="button" class="btn" data-act="recite-hub">换一组</button>' +
        '<button type="button" class="btn ghost" data-act="to-home">返回首页</button></div></div>';
    }
    var st = reciteStats(null);
    var unknown = st.total - st.known;
    var pct = st.total ? Math.round(st.known / st.total * 100) : 0;
    var head = '<div class="page-head"><span class="eyebrow">背诵模式</span><h1>先自己说，再翻面</h1>' +
      '<p>章节知识点、对比表、回忆卡都放在一起背，一共 ' + st.total + ' 张。看正面在心里说完整，再点『显示答案』；没记住的会在这一轮最后再来一次，直到都点过『记住了』。</p></div>';
    var panel = '<div class="progress-card"><div class="stats-row">' +
      '<div class="stat"><b>' + st.total + '</b><span>背诵卡</span></div>' +
      '<div class="stat"><b>' + st.known + '</b><span>已记住</span></div>' +
      '<div class="stat"><b>' + unknown + '</b><span>还要过</span></div>' +
      '<div class="stat"><b>' + pct + '%</b><span>掌握</span></div>' +
      '</div><div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="bar-label">已记住按上一次背诵结果算 · 换设备前在设置里导出记录</div></div>';
    var actions = '<div class="quiz-actions">' +
      '<button type="button" class="btn primary" data-act="recite-all">' + icon('play') + '全部随机背诵（' + st.total + ' 张）</button>' +
      (unknown ? '<button type="button" class="btn" data-act="recite-unknown">' + icon('target') + '只背没记住的（' + unknown + ' 张）</button>' : '') +
      '</div>';
    var rows = CHAPTERS.map(function (ch) {
      var cs = reciteStats(ch.i);
      var cpct = cs.total ? Math.round(cs.known / cs.total * 100) : 0;
      return '<div class="quiz-ch-row">' +
        '<a class="quiz-ch-main" href="#/learn?ch=' + ch.i + '"><span class="ch-num">' + pad2(ch.i) + '</span>' +
          '<span class="ch-main"><span class="ch-name">' + esc(ch.title) + '</span>' +
          '<span class="ch-bar"><i style="width:' + cpct + '%"></i></span>' +
          '<span class="ch-meta">' + cs.total + ' 张 · 已记住 ' + cs.known + ' 张</span></span></a>' +
        '<div class="quiz-ch-actions">' +
          '<button type="button" class="btn small primary" data-act="recite-ch" data-ch="' + ch.i + '">背这章</button>' +
        '</div>' +
      '</div>';
    }).join('');
    return head + panel + actions +
      '<div class="section-title"><h2>按章节背</h2><span>先挑最没底的一章</span></div>' +
      '<div class="quiz-ch-list">' + rows + '</div>' +
      '<p class="home-foot">背诵卡由章节精讲、对比表和回忆卡自动合成 · 背诵记录只存在当前浏览器</p>';
  }

  // ---------- 考前速查 ----------
  function viewQuick() {
    var cards = QUICK.map(function (q) {
      return '<a class="quick-item" href="#/learn?ch=' + q.ch + '">' +
        '<span class="quick-num">' + pad2(q.i) + '</span>' +
        '<span class="quick-main"><b>' + esc(q.title) + '</b>' +
        q.lines.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') +
        '<small>第 ' + q.ch + ' 章 · 点开看精讲</small></span></a>';
    }).join('');
    var finalq = FINALQ.map(function (f, i) {
      return '<details class="final-q"><summary><span>' + (i + 1) + '</span>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>';
    }).join('');
    return '<div class="page-head"><span class="eyebrow">录音划重点</span><h1>考前速查</h1>' +
      '<p>录音里反复出现的 10 个高频点（P3）+ PPT 第 43–44 页 12 道自测题。考前最后一天，先自己答再展开。</p></div>' +
      '<div class="quick-list">' + cards + '</div>' +
      '<div class="section-title"><h2>PPT 自测 12 题（P43–44）</h2><span>先自己答，再展开</span></div>' +
      '<div class="final-list">' + finalq + '</div>' +
      '<p class="home-foot">据《药理学 · 期末考点精讲》P3、P43–44 整理 · 以本班教材和老师课件为准</p>' +
      '<div class="quick-print"><button type="button" class="btn ghost" data-act="print">打印这一页</button></div>';
  }

  // ---------- 学习报告 ----------
  function viewReport() {
    var roll = quizRollup(), w = wrongInfo(), rec = reciteStats(null);
    var weak = CHAPTERS.map(function (ch) { var st = chapterStats(ch.i); return { ch: ch, st: st }; })
      .filter(function (x) { return x.st.done > 0; })
      .sort(function (a, b) { return (a.st.acc - b.st.acc) || (b.st.done - a.st.done); })
      .slice(0, 3);
    var weakHtml = weak.length
      ? weak.map(function (x) {
          return '<a class="weak-row" href="#/learn?ch=' + x.ch.i + '"><b>第 ' + x.ch.i + ' 章 · ' + esc(x.ch.tab) + '</b>' +
            '<span>正确率 ' + x.st.acc + '% · 已做 ' + x.st.done + '/' + x.st.total + '</span></a>';
        }).join('')
      : '<p class="muted">还没做过自测。做完几章后，这里会按正确率列出最薄弱的章节。</p>';

    var overview = '<div class="report-grid">' +
      '<div class="report-card"><span>自测正确率</span><b>' + (roll.done ? roll.acc + '%' : '—') + '</b><small>' + roll.done + ' / ' + roll.total + ' 已做</small></div>' +
      '<div class="report-card"><span>错题本</span><b>' + w.book + '</b><small>错题 ' + w.wrong + ' · 待巩固 ' + w.consolidating + '</small></div>' +
      '<div class="report-card"><span>已过章节</span><b>' + visitedCount() + '/' + CHAPTERS.length + '</b><small>翻开精讲就算看过</small></div>' +
      '<div class="report-card"><span>背诵记住</span><b>' + rec.known + '/' + rec.total + '</b><small>已记住 / 总卡数</small></div>' +
    '</div>';

    var days = last7();
    var max = 1;
    days.forEach(function (d) { if (d.total > max) max = d.total; });
    var bars = '<div class="report-panel"><h2>最近 7 天</h2><div class="day-bars">' + days.map(function (d) {
      var h = d.total ? Math.max(6, Math.round(d.total / max * 100)) : 0;
      return '<div class="day-col' + (d.today ? ' today' : '') + '"><div class="day-bar"><i style="height:' + h + '%"></i></div>' +
        '<small>' + d.total + '</small><span>' + d.label + '</span></div>';
    }).join('') + '</div>' +
    '<p class="muted small-p">做题和背背诵卡都算一次；同一天同一题/同一张卡只计一次。连续 ' + streakDays() + ' 天有学习记录。</p></div>';

    var rowIdx = CHAPTERS.map(function (ch) {
      var st = chapterStats(ch.i), rs = reciteStats(ch.i);
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      return '<a class="report-ch" href="#/learn?ch=' + ch.i + '">' +
        '<span class="ch-num">' + pad2(ch.i) + '</span>' +
        '<span class="report-ch-main"><b>' + esc(ch.title) + '</b>' +
          '<span class="ch-bar"><i style="width:' + pct + '%"></i></span>' +
          '<small>自测 ' + st.done + '/' + st.total + (st.done ? ' · 正确率 ' + st.acc + '%' : '') +
          ' · 背诵 ' + rs.known + '/' + rs.total + (state.visited[ch.i] ? ' · 已看过' : '') + '</small></span></a>';
    }).join('');

    var weakKp = weakKps(null, 5);
    var weakKpHtml = weakKp.length
      ? weakKp.map(function (x) {
          return '<button type="button" class="weak-row" data-act="start-kp-name" data-kp="' + esc(x.kp) + '"><b>第 ' + x.ch + ' 章 · ' + esc(x.kp) + '</b>' +
            '<span>已做 ' + x.done + '/' + x.total + ' · 正确率 ' + Math.round(x.good / x.done * 100) + '% · 点开专项练</span></button>';
        }).join('')
      : '<p class="muted">暂无薄弱知识点记录。做题后，错题集中的知识点会出现在这里。</p>';
    var diffRows = ['A', 'B', 'C'].map(function (d) {
      var t = 0, dn = 0, gd = 0;
      QUIZ.forEach(function (q) { if (q.diff !== d) return; t++; var r = state.records[q.id]; if (r) { dn++; if (r.correct) gd++; } });
      return '<div class="report-card"><span>' + DIFF_LABEL[d] + '</span><b>' + (dn ? Math.round(gd / dn * 100) + '%' : '—') + '</b><small>已做 ' + dn + ' / ' + t + ' 题</small></div>';
    }).join('');
    return '<div class="page-head"><span class="eyebrow">学习报告</span><h1>看哪里该回头补</h1>' +
      '<p>正确率按每题最近一次作答计算；背选择题和背诵卡不计入自测正确率。报告只存储在当前浏览器。</p></div>' +
      overview +
      '<div class="report-panel"><h2>最该回头看的章节</h2>' + weakHtml + '</div>' +
      '<div class="report-panel"><h2>薄弱知识点</h2>' + weakKpHtml + '</div>' +
      '<div class="report-grid">' + diffRows + '</div>' +
      bars +
      '<div class="report-panel"><h2>各章明细</h2><div class="report-ch-list">' + rowIdx + '</div></div>';
  }

  // ---------- 搜索 ----------
  function hl(text, q) {
    var raw = String(text == null ? '' : text);
    if (!q) return esc(raw);
    var lower = raw.toLowerCase(), lq = q.toLowerCase();
    if (lower.indexOf(lq) < 0) return esc(raw);
    var out = '', i = 0, idx;
    while ((idx = lower.indexOf(lq, i)) >= 0) {
      out += esc(raw.slice(i, idx)) + '<mark>' + esc(raw.slice(idx, idx + q.length)) + '</mark>';
      i = idx + q.length;
    }
    return out + esc(raw.slice(i));
  }
  function snippet(text, q, len) {
    var raw = String(text == null ? '' : text);
    len = len || 90;
    if (raw.length <= len) return raw;
    var idx = raw.toLowerCase().indexOf(q.toLowerCase());
    if (idx < 0) return raw.slice(0, len) + '…';
    var start = Math.max(0, idx - 28);
    var end = Math.min(raw.length, start + len);
    return (start > 0 ? '…' : '') + raw.slice(start, end) + (end < raw.length ? '…' : '');
  }
  function searchHits(query) {
    var q = (query || '').trim();
    if (!q) return null;
    var lq = q.toLowerCase();
    var res = { k: [], quiz: [], xxt: [], compare: [], recall: [] };
    CHAPTERS.forEach(function (ch) {
      ch.sections.forEach(function (sec, si) {
        var parts = [sec.title];
        (sec.items || []).forEach(function (it) { parts.push(it.t + '：' + it.d); });
        (sec.bullets || []).forEach(function (b) { parts.push(b); });
        if (sec.note) parts.push(sec.note);
        var hay = parts.join('\n').toLowerCase();
        if (hay.indexOf(lq) >= 0) {
          var best = parts.filter(function (p) { return p.toLowerCase().indexOf(lq) >= 0; })[0] || sec.title;
          res.k.push({ ch: ch, si: si, sec: sec, snippet: snippet(best, q) });
        }
      });
    });
    QUIZ.forEach(function (q2) {
      var hay = (q2.q + '\n' + q2.options.join('\n') + '\n' + (q2.explain || '') + '\n' + (q2.kp || '') + '\n' + (q2.focus || '')).toLowerCase();
      if (hay.indexOf(lq) >= 0) res.quiz.push(q2);
    });
    XXT_QUIZ.forEach(function (q2) {
      var hay = (q2.q + '\n' + q2.options.join('\n') + '\n' + (q2.explain || '') + '\n' + (q2.kp || '') + '\n学习通').toLowerCase();
      if (hay.indexOf(lq) >= 0) res.xxt.push(q2);
    });
    COMPARE.forEach(function (c) {
      var hay = (c.title + '\n' + c.cols.join('\n') + '\n' + c.rows.map(function (r) { return r.join('\n'); }).join('\n') + '\n' + (c.note || '')).toLowerCase();
      if (hay.indexOf(lq) >= 0) res.compare.push(c);
    });
    RECALL.forEach(function (c) {
      var hay = (c.q + '\n' + c.a).toLowerCase();
      if (hay.indexOf(lq) >= 0) res.recall.push(c);
    });
    return res;
  }
  function viewSearch() {
    ui.focusSearch = true;
    return '<div class="page-head"><span class="eyebrow">搜索</span><h1>找知识点、题、对比表</h1>' +
      '<p>搜一个词，比如『血栓』『槟榔肝』『CIN』『Bcl-2』，把散在不同章里的相关考点一次翻出来。</p></div>' +
      '<div class="search-box"><span class="search-ico">' + icon('search') + '</span>' +
      '<input id="search-input" class="search-input" type="search" placeholder="搜知识点 / 题目 / 对比表 / 回忆卡…" autocomplete="off" aria-label="搜索"></div>' +
      '<div id="search-results" class="search-results"></div>';
  }
  function renderSearchResults() {
    var box = document.getElementById('search-results');
    if (!box) return;
    var q = ui.searchQuery;
    if (!q.trim()) {
      box.innerHTML = '<div class="empty small">输入关键词开始搜索。比如『槟榔肝』、『凋亡』、『霍奇金』。</div>';
      return;
    }
    var res = searchHits(q);
    var total = res.k.length + res.quiz.length + res.xxt.length + res.compare.length + res.recall.length;
    if (!total) {
      box.innerHTML = '<div class="empty small">没有找到『' + esc(q.trim()) + '』。换个短一点的词试试。</div>';
      return;
    }
    function group(title, count, items) {
      if (!items.length) return '';
      return '<section class="result-group"><div class="result-title"><h2>' + title + '</h2><span>' + count + ' 条</span></div>' + items.join('') + '</section>';
    }
    var k = res.k.slice(0, 16).map(function (x) {
      return '<button type="button" class="result-item" data-act="open-kcard" data-ch="' + x.ch.i + '" data-sec="' + x.si + '">' +
        '<span class="result-badge k">知识点</span><span class="result-main"><b>第 ' + x.ch.i + ' 章 · ' + esc(x.sec.title) + '</b>' +
        '<small>' + hl(x.snippet, q) + '</small></span></button>';
    });
    var qz = res.quiz.slice(0, 12).map(function (x) {
      return '<button type="button" class="result-item" data-act="start-one" data-id="' + x.id + '">' +
        '<span class="result-badge q">自测题</span><span class="result-main"><b>' + hl(x.q, q) + '</b>' +
        '<small>第 ' + x.ch + ' 章 · 点开做这道题</small></span></button>';
    });
    var xxtHits = res.xxt.slice(0, 12).map(function (x) {
      return '<button type="button" class="result-item" data-act="start-one" data-id="' + x.id + '">' +
        '<span class="result-badge xxt">学习通</span><span class="result-main"><b>' + hl(x.q, q) + '</b>' +
        '<small>学习通 · ' + esc(x.kp) + ' · 点开做这道题</small></span></button>';
    });
    var cp = res.compare.slice(0, 10).map(function (x) {
      return '<a class="result-item" href="#/compare?id=' + encodeURIComponent(x.id) + '">' +
        '<span class="result-badge c">对比表</span><span class="result-main"><b>' + hl(x.title, q) + '</b>' +
        '<small>第 ' + x.ch + ' 章 · 点开对照看</small></span></a>';
    });
    var rc = res.recall.slice(0, 10).map(function (x) {
      return '<button type="button" class="result-item" data-act="open-recall-ch" data-ch="' + x.ch + '">' +
        '<span class="result-badge r">回忆卡</span><span class="result-main"><b>' + hl(snippet(x.q, q, 80), q) + '</b>' +
        '<small>第 ' + x.ch + ' 章 · 点开背本章回忆卡</small></span></button>';
    });
    box.innerHTML = group('知识点', res.k.length, k) + group('自测题', res.quiz.length, qz) +
      group('学习通里的题', res.xxt.length, xxtHits) +
      group('对比表', res.compare.length, cp) + group('回忆卡', res.recall.length, rc);
  }

  // ---------- 设置 ----------
  function viewSettings() {
    var th = state.settings.theme, ft = state.settings.font;
    function seg(act, val, cur, label) {
      return '<button type="button" class="' + (cur === val ? 'on' : '') + '" data-act="' + act + '" data-val="' + val + '" aria-pressed="' + (cur === val) + '">' + label + '</button>';
    }
    return '<div class="page-head"><span class="eyebrow">设置</span><h1>外观与数据</h1><p>所有设置、做题记录和背诵进度都保存在这个浏览器里。</p></div>' +
      '<div class="panel settings-panel"><h2>外观</h2>' +
        '<div class="setting-row"><div><b>主题</b><small>跟着系统走，或者固定一种</small></div>' +
        '<div class="seg" role="group" aria-label="主题">' + seg('theme', 'auto', th, '跟随系统') + seg('theme', 'light', th, '浅色') + seg('theme', 'dark', th, '深色') + '</div></div>' +
        '<div class="setting-row"><div><b>字号</b><small>手机上觉得小可以放大一号</small></div>' +
        '<div class="seg" role="group" aria-label="字号">' + seg('font', 'standard', ft, '标准') + seg('font', 'large', ft, '大') + '</div></div>' +
      '</div>' +
      '<div class="panel settings-panel"><h2>答题</h2>' +
        '<div class="setting-row"><div><b>答完自动展开解析</b><small>关着时答完只判分，点「讲解」才看解析；背题模式始终展开</small></div>' +
        '<button type="button" class="switch" role="switch" aria-checked="' + state.settings.autoExplain + '" aria-label="答完自动展开解析" data-act="toggle-auto-explain"></button></div>' +
      '</div>' +
      '<div class="panel settings-panel"><h2>数据</h2>' +
      '<p>做题、错题本、背诵记录和看过的章节都只存在当前浏览器。换设备或清浏览器数据前，先导出。</p>' +
        '<div class="backup-row"><button type="button" class="btn" data-act="export">导出记录</button>' +
        '<button type="button" class="btn ghost" data-act="import">导入记录</button>' +
        '<button type="button" class="btn ghost" data-act="clear-visited">清除已看过标记</button></div>' +
        '<button type="button" class="reset-link" data-act="reset">重置全部进度</button>' +
      '</div>' +
      '<div class="panel settings-panel about"><h2>关于这份材料</h2>' +
      '<p>知识点按《药理学 · 期末考点精讲》45 页 PPT 整理（P4–P42 正片 + P2/P45 附录），章节顺序与 PPT 的 7 组考点一致。197 道 PPT 自测题、21 张对比表、背诵卡都是照 PPT 编写的，<b>不是老师题库或原题</b>。240 道押题来自医考帮题库与平时作业/测验押题，与 PPT 自测分开计。另有《药理学习通.docx》里的 ' + XXT_QUIZ.length + ' 道<b>学习通里的题</b>，在「学习通」专区按 24 组作业 / 测试单独刷、单独计进度；原文档只给答案，逐题解析为本站根据原答案整理。背诵模式把每一条章节知识点、每张对比表和回忆卡自动合成卡片，先自己说再翻面。带 ▲ 的页是教材口径补全，不是老师原话；考试请以本班教材和老师课件为最终依据。</p>' +
        '<p class="muted">版本 v' + VERSION + ' · 单文件离线版 · 进度保存在 localStorage</p>' +
      '</div>';
  }

  // ---------- 导出 / 导入 / 重置 ----------
  function exportState() {
    var data = {
      app: 'pharmacology-review', version: VERSION, exportedAt: new Date().toISOString(),
      records: state.records, cards: state.cards, visited: state.visited, stars: state.stars,
      recite: { log: state.recite.log },
      lastChapter: state.lastChapter, daily: state.daily, settings: state.settings, lastGroup: state.lastGroup, session: state.session, sessions: state.sessions
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    a.href = url;
    a.download = '药理学复习记录-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('已导出记录文件');
  }
  function importStateFromFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var raw = JSON.parse(String(reader.result || ''));
        if (!raw || typeof raw !== 'object') throw new Error('bad file');
        if (!window.confirm('导入会覆盖当前全部做题、错题本、背诵记录和看过的章节（外观设置保留文件里的）。确定继续？')) return;
        var keep = state.settings;
        var s = normalizeState(raw);
        if (!raw.settings) s.settings = keep;
        s.session = null; s.sessions = {}; s.recall = null; s.recite.session = null;
        state = s;
        save(); applySettings(); render();
        toast('记录已导入');
      } catch (e) {
        toast('这个文件读不出来，确认是本站导出的 JSON 记录吗？');
      }
    };
    reader.readAsText(file, 'utf-8');
  }
  function resetProgress() {
    if (!window.confirm('确定清空全部做题记录、错题本、收藏、背诵记录和看过的章节吗？这个操作不能撤销。')) return;
    var keep = state.settings;
    state = defaultState();
    state.settings = keep;
    save();
    try { localStorage.removeItem(KEY); save(); } catch (e) { /* ignore */ }
    closeSheet();
    toast('进度已重置');
    go('#/home');
  }

  // ---------- 题号面板 ----------
  function openSheet() {
    var s = state.session; if (!s) return;
    var root = document.getElementById('modal-root');
    if (!root) return;
    var cells = s.ids.map(function (id, i) {
      var a = s.answers[id];
      var cls = 'sheet-num';
      if (i === s.idx) cls += ' current';
      if (a) cls += a.correct ? ' ok' : ' bad';
      else if (s.answered[id]) cls += ' done';
      return '<button type="button" class="' + cls + '" data-act="jump" data-idx="' + i + '">' + (i + 1) + '</button>';
    }).join('');
    root.innerHTML = '<div class="sheet-backdrop" data-act="close-sheet"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="题号">' +
      '<div class="sheet-head"><h3>题号 · 共 ' + s.ids.length + ' 题</h3>' +
      '<button type="button" class="icon-btn" data-act="close-sheet" aria-label="关闭">' + icon('x') + '</button></div>' +
      '<p class="sheet-hint">绿 = 作答正确 · 红 = 作答错误 · 空 = 未答</p>' +
      '<div class="sheet-grid">' + cells + '</div></div>';
    document.body.classList.add('has-sheet');
  }
  function closeSheet() {
    var root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    document.body.classList.remove('has-sheet');
  }


  // ---------- 押题专区（独立题池，不计入 PPT 自测 / 模拟） ----------
  function yatiCards(list, label) {
    return (list || []).map(function (x, i) {
      return '<details class="kcard yati-card"><summary><b>' + label + (i + 1) + ' · ' + esc(x.title) + '</b></summary>' +
        '<div style="white-space:pre-wrap;overflow-x:auto;padding:8px 0">' + esc(x.body) + '</div></details>';
    }).join('');
  }
  function yatiGroups() {
    var map = {}, order = [];
    (YATI.quiz || []).forEach(function (q) {
      var g = q.group || '其他';
      if (!map[g]) { map[g] = 0; order.push(g); }
      map[g]++;
    });
    return order.map(function (g) { return { name: g, n: map[g] }; });
  }
  function viewYati() {
    var yquiz = YATI.quiz || [];
    var yDone = yquiz.filter(function (q) { return state.records[q.id]; }).length;
    var yGood = yquiz.filter(function (q) { var r = state.records[q.id]; return r && r.correct; }).length;
    var gs = yatiGroups();
    return resumeBannerHtml('yati') + '<div class="yati-head"><span class="yb-tag" style="display:inline-block;background:#7c2d12;color:#ffedd5;font-size:11px;font-weight:800;letter-spacing:2px;padding:3px 10px;border-radius:999px">押题专区 · 与 PPT 自测分开计</span><h1>药理学 · 期末押题</h1>' +
      '<p>医考帮临床期末题库 + 平时作业 / 测验押题：按老师最后一课录音重点 PPT 的 7 组考点蒸馏出 240 道（单选 200 + 多选 40），另有 PPT 自测 12 道简答。选择题不保证原题重现，每题带来源、押题理由与解析。</p></div>' +
      '<div class="yati-jump">' +
        '<button type="button" class="hot" style="grid-column:1/-1;background:#047857;color:#fff" data-act="continue-pool" data-pool="yati">▶ 继续上次刷题（押题 · ' + poolStatText(yquiz) + '）</button>' +
        '<button type="button" class="hot" data-act="start-yati" style="grid-column:1/-1">🎲 押题 240 随机刷<small>已做 ' + yDone + ' / ' + yquiz.length + ' 题 · 答对 ' + yGood + '</small></button>' +
        '<button type="button" data-act="start-yati-order">📋 顺序刷<small>按 7 组考点顺序</small></button>' +
        '<button type="button" data-act="start-yati-study">👀 背题模式<small>直接看答案和解析</small></button>' +
        '<button type="button" data-act="yati-jump" data-to="yati-short">📝 简答 12<small>PPT P43–44 自测原题</small></button>' +
        '<button type="button" data-act="yati-jump" data-to="yati-groups">🧭 按考点组刷<small>7 组 · 挑一组开始</small></button>' +
      '</div>' +
      '<div class="quiz-actions">' + poolWrongButton('yati') + '</div>' +
      kindSectionsHtml('yati', yquiz) +
      '<div class="section-title yati-sec" id="yati-short"><h2>📝 简答自测 12（PPT P43–44）</h2><span>先自己说要点，再展开对照答案</span></div>' + yatiCards(YATI.short || [], '简答') +
      '<div class="section-title yati-sec" id="yati-groups"><h2>按考点组刷</h2><span>7 组 · 点一组开始</span></div>' +
      '<div class="quiz-actions">' + gs.map(function (g) { return '<button type="button" class="btn small" data-act="start-yati-group" data-group="' + esc(g.name) + '">' + esc(g.name) + '（' + g.n + '）</button>'; }).join('') + '</div>' +
      '<div class="panel" style="margin-top:16px"><p><b>题库来源：</b>医考帮临床期末题库 · 药理学 1751 题（名校本科 / 执医 / 执助原题，答案解析原样未改）。</p>' +
        '<p><b>押题依据：</b>① 老师最后一课录音整理的 45 页重点 PPT —— 7 组考点与强调程度；② 平时作业 / 测验风格 —— 基础概念、首选药、不良反应。</p>' +
        '<p><b>权重配比（240 题）：</b>抗菌 48 &gt; 激素与降糖 42 &gt; 心血管 36 = 传出神经 36 &gt; 药动 30 &gt; 药效 24 = 中枢与镇痛 24。PPT 没讲的抗癫痫 / 局麻 / 抗肿瘤不押。</p>' +
        '<p><b>选法：</b>PPT 点名关键词强加权 → 作业风格词（首选 / 不良反应 / 禁忌 / 中毒 / 解救）→ 名校本科原题优先 → 章节上限防霸榜。每题答完都能看到这道题的押题理由。</p>' +
        '<p class="meta">押题是按重点蒸馏的高频基础题，不保证原题重现；考试以老师课件为准。押题进度单独计，做题记录、收藏和错题本和 PPT 自测一并保存。</p></div>';
  }

  // ---------- 学习通题库（《药理学习通.docx》，独立题池） ----------
  function viewXuexitong() {
    var roll = xxtRollup();
    var secTotal = XXT_SECTIONS.length;
    var singleTotal = 0, multiTotal = 0;
    XXT_QUIZ.forEach(function (q) { if (isMulti(q)) multiTotal++; else singleTotal++; });
    var pct = roll.total ? Math.round(roll.done / roll.total * 100) : 0;
    var hero = '<section class="xxt-hero">' +
      '<span class="xxt-kicker">学习通 · 作业与章节测试</span>' +
      '<h1>学习通里的题</h1>' +
      '<p>来自学习通《药理学习通.docx》里的 ' + secTotal + ' 组题，共 <b>' + roll.total + '</b> 道：单选 ' + singleTotal + '、多选 ' + multiTotal + '，下面可以<b>单选、多选分开刷</b>。这些是<b>学习通里的题</b>，和 PPT 自编题、押题题库分开统计。</p>' +
      '<div class="xxt-hero-actions">' +
        '<button type="button" class="btn xxt-main" style="background:#047857;color:#fff;font-weight:800" data-act="continue-pool" data-pool="xxt">▶ 继续上次刷题' + (roll.done ? '（已做 ' + roll.done + '/' + roll.total + '）' : '') + '</button>' +
        '<button type="button" class="btn xxt-main" data-act="xxt-start">随机刷全部（' + roll.total + '）</button>' +
        '<button type="button" class="btn xxt-ghost" data-act="xxt-order">按学习通原顺序刷</button>' +
        '<button type="button" class="btn xxt-ghost" data-act="xxt-study">背题模式 · 看答案</button>' +
      '</div>' +
    '</section>';
    var panel = '<div class="progress-card xxt-progress">' +
      '<div class="stats-row">' +
        '<div class="stat"><b>' + roll.done + '</b><span>已做</span></div>' +
        '<div class="stat"><b>' + roll.good + '</b><span>做对</span></div>' +
        '<div class="stat"><b>' + (roll.done ? roll.acc + '%' : '—') + '</b><span>正确率</span></div>' +
        '<div class="stat"><b>' + roll.inWrong + '</b><span>错题本</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="bar-label">学习通进度 ' + roll.done + ' / ' + roll.total + '（' + pct + '%）· 错题和其他题库共用错题本，连对 2 次移出 · 背题模式不记入做题记录</div>' +
    '</div>';
    function kindStat(multi) {
      var list = XXT_QUIZ.filter(function (q) { return isMulti(q) === multi; });
      var done = list.filter(function (q) { return state.records[q.id]; }).length;
      var good = list.filter(function (q) { var r = state.records[q.id]; return r && r.correct; }).length;
      return { total: list.length, text: '已做 ' + done + ' / ' + list.length + ' 题 · 答对 ' + good };
    }
    var sStat = kindStat(false), mStat = kindStat(true);
    var kinds = '<div class="quiz-actions">' + poolWrongButton('xxt') + '</div>' +
      '<div class="section-title xxt-list-title"><h2>单选题（' + sStat.total + '）</h2><span>' + sStat.text + '</span></div>' +
      '<div class="yati-jump">' +
        '<button type="button" class="hot" style="background:linear-gradient(135deg,#1d4f8e,#2e6bb4)" data-act="xxt-start-kind" data-kind="single" data-mode="order">📋 单选顺序刷<small>' + sStat.text + '</small></button>' +
        '<button type="button" style="background:#15355f;color:#dbeafe" data-act="xxt-start-kind" data-kind="single" data-mode="random">🎲 单选随机刷<small>打乱顺序</small></button>' +
        '<button type="button" style="background:#15355f;color:#dbeafe" data-act="xxt-start-kind" data-kind="single" data-mode="study">👀 单选背题<small>直接看答案解析</small></button>' +
      '</div>' +
      '<div class="section-title xxt-list-title"><h2>多选题（' + mStat.total + '）</h2><span>' + mStat.text + ' · 全对才得分</span></div>' +
      '<div class="yati-jump">' +
        '<button type="button" class="hot" style="background:linear-gradient(135deg,#6d28d9,#9333ea)" data-act="xxt-start-kind" data-kind="multi" data-mode="order">📋 多选顺序刷<small>' + mStat.text + '</small></button>' +
        '<button type="button" style="background:#3b0764;color:#ede9fe" data-act="xxt-start-kind" data-kind="multi" data-mode="random">🎲 多选随机刷<small>打乱顺序</small></button>' +
        '<button type="button" style="background:#3b0764;color:#ede9fe" data-act="xxt-start-kind" data-kind="multi" data-mode="study">👀 多选背题<small>直接看答案解析</small></button>' +
      '</div>';
    var cards = XXT_SECTIONS.map(function (sec) {
      var st = xxtSectionStats(sec.i);
      var donePct = st.total ? Math.round(st.done / st.total * 100) : 0;
      var stat = st.done ? ('已做 ' + st.done + '/' + st.total + ' · 正确率 ' + st.acc + '%') : '还没做过';
      return '<article class="xxt-card">' +
        '<div class="xxt-card-head"><span class="xxt-num">' + pad2(sec.i) + '</span>' +
          '<div class="xxt-card-name"><h3>' + esc(sec.title) + '</h3>' +
            '<p>' + esc(sec.group) + ' · ' + sec.count + ' 题 · 单选 ' + sec.single + ' / 多选 ' + sec.multi + '</p></div></div>' +
        '<div class="xxt-bar"><i style="width:' + donePct + '%"></i></div>' +
        '<div class="xxt-card-foot"><span class="xxt-card-stat">' + stat + '</span>' +
          '<span class="xxt-card-btns">' +
            '<button type="button" class="btn small primary" data-act="xxt-start-sec" data-sec="' + sec.id + '">刷题</button>' +
            '<button type="button" class="btn small" data-act="xxt-study-sec" data-sec="' + sec.id + '">背题</button>' +
          '</span></div>' +
      '</article>';
    }).join('');
    var list = '<div class="section-title xxt-list-title"><h2>按学习通的 ' + secTotal + ' 组刷</h2><span>作业 / 单元测试 / 章节测试</span></div>' +
      '<div class="xxt-grid">' + cards + '</div>';
    var about = '<div class="panel xxt-about">' +
      '<h2>学习通里的题 · 来源说明</h2>' +
      '<p>题目、选项和答案都来自《药理学习通.docx》里的学习通作业与测试，共 24 组、418 条（原文档里跨组重复出现的题也保留）。只清理了 Word 里粘进来的多余题号、分值尾巴和 .xls 文件名；没有改题干、选项和答案。</p>' +
      '<p>原文档只给答案字母；现已根据原答案逐题补上四段解析（正确答案 / 核心机制 / 逐项分析 / 记忆点），解析为本站整理，以老师课件为准。答错照样进全站错题本，收藏、搜索和云同步也都能用。</p>' +
      '<p>这些是<b>学习通里的题</b>，不是 PPT 自编题，也不属于 240 道押题；PPT 自测与模拟考试仍只统计 PPT 自测，学习通题的进度单独统计。</p>' +
      '<div class="xxt-cross"><a class="btn small ghost" href="#/quiz">← PPT 自测（' + QUIZ.length + '）</a><a class="btn small ghost" href="#/yati">押题专区（' + (YATI.quiz || []).length + '）</a><a class="btn small ghost" href="#/wrong">错题本</a></div>' +
    '</div>';
    return resumeBannerHtml('xxt') + hero + panel + kinds + list + about;
  }

  // ---------- 学习通2（单选/多选分开，独立题池） ----------
  function viewXuetong2() {
    function stat(list) {
      var done = list.filter(function (q) { return state.records[q.id]; }).length;
      var good = list.filter(function (q) { var r = state.records[q.id]; return r && r.correct; }).length;
      return '已做 ' + done + ' / ' + list.length + ' 题 · 答对 ' + good;
    }
    return resumeBannerHtml('xt2') + '<div class="yati-head" style="background:linear-gradient(135deg,#d1fae5,#6ee7b7 60%,#10b981);color:#022c22"><span class="yb-tag" style="display:inline-block;background:#022c22;color:#a7f3d0;font-size:11px;font-weight:800;letter-spacing:2px;padding:3px 10px;border-radius:999px">学习通2 · 与 PPT 自测 / 押题分开计</span><h1 style="color:#022c22">药理学 · 学习通2</h1>' +
      '<p style="color:#022c22">学习通2 练习题共 353 道：单选题 244、多选题 109，分开刷。每题带答案和详细解析（正确答案 / 核心机制 / 逐项分析 / 记忆点）。题干选项照原文档，答案按学习通教师批阅逐题核对，解析为本站根据批阅答案整理。</p></div>' +
      '<div class="yati-jump">' +
        '<button type="button" class="hot" style="grid-column:1/-1;background:#047857;color:#fff" data-act="continue-pool" data-pool="xt2">▶ 继续上次刷题（学习通2 · ' + poolStatText(XT2Q) + '）</button>' +
        '<button type="button" data-act="start-pool-all" data-pool="xt2" data-mode="random">🎲 随机刷全部（353）</button>' +
        '<button type="button" data-act="start-pool-all" data-pool="xt2" data-mode="order">📋 按原顺序刷全部</button>' +
        '<button type="button" data-act="start-pool-all" data-pool="xt2" data-mode="study">👀 背题模式 · 看答案</button>' +
      '</div>' +
      '<div class="quiz-actions">' + poolWrongButton('xt2') + '</div>' +
      '<div class="section-title"><h2>单选题（244）</h2><span>' + stat(XT2.single || []) + '</span></div>' +
      '<div class="yati-jump">' +
        '<button type="button" class="hot" data-act="start-xt2" data-kind="single" data-mode="order">📋 单选顺序刷<small>' + stat(XT2.single || []) + '</small></button>' +
        '<button type="button" data-act="start-xt2" data-kind="single" data-mode="random">🎲 单选随机刷<small>打乱顺序</small></button>' +
        '<button type="button" data-act="start-xt2" data-kind="single" data-mode="study">👀 单选背题<small>直接看答案解析</small></button>' +
      '</div>' +
      '<div class="section-title"><h2>多选题（109）</h2><span>' + stat(XT2.multi || []) + ' · 全对才得分</span></div>' +
      '<div class="yati-jump">' +
        '<button type="button" class="hot" data-act="start-xt2" data-kind="multi" data-mode="order">📋 多选顺序刷<small>' + stat(XT2.multi || []) + '</small></button>' +
        '<button type="button" data-act="start-xt2" data-kind="multi" data-mode="random">🎲 多选随机刷<small>打乱顺序</small></button>' +
        '<button type="button" data-act="start-xt2" data-kind="multi" data-mode="study">👀 多选背题<small>直接看答案解析</small></button>' +
      '</div>' +
      '<div class="panel" style="margin-top:16px"><p>学习通2 答错的题自动进错题本（上面可只刷学习通2错题），连对 2 次移出；背题不记入。做题记录、收藏与药理其他题池一并保存；学习通2 不计入 PPT 自测进度和模拟期末。</p></div>';
  }

  // ---------- 渲染 ----------
  function render() {
    var route = parseHash();
    var html = '', title = '药理学 · 期末冲刺';
    switch (route.path) {
      case '/home': html = viewHome(); break;
      case '/learn':
        var ci = learnChapterFromParams(route.params);
        html = viewLearn(route.params);
        title = '第 ' + ci + ' 章 · ' + (chByI.get(ci) ? chByI.get(ci).tab : '') + ' · 药理学';
        break;
      case '/compare':
        html = viewCompare(route.params);
        var cid = route.params.get('id');
        var c = compareById.get(cid) || COMPARE[0];
        if (c) title = c.title + ' · 对比速记';
        break;
      case '/quiz':
        // 自测页恒为 PPT 自测入口（只显示本池继续卡），答题在 /practice，
        // 避免别的题池会话占着自测页串进来。
        html = viewQuizHub(); title = '自测刷题 · 药理学';
        break;
      case '/practice':
        if (state.session) { html = viewQuiz(); title = (POOL_LABEL[state.session.pool] || '刷题') + ' · ' + state.session.title; }
        else { html = viewQuizHub(); title = '自测刷题 · 药理学'; }
        break;
      case '/xuexitong': html = viewXuexitong(); title = '学习通里的题 · 药理学'; break;
      case '/yati': html = viewYati(); title = '押题专区 · 药理学'; break;
      case '/xuetong2': html = viewXuetong2(); title = '学习通2 · 药理学'; break;
      case '/summary': html = viewSummary(); title = '本组小结 · 药理学'; break;
      case '/wrong': html = viewWrong(route.params); title = '错题本 · 药理学'; break;
      case '/recall': html = viewRecall(); title = '主动回忆 · 药理学'; break;
      case '/recite': html = viewRecite(); title = '背诵 · 药理学'; break;
      case '/quick': html = viewQuick(); title = '考前速查 · 药理学'; break;
      case '/report': html = viewReport(); title = '学习报告 · 药理学'; break;
      case '/search': html = viewSearch(); title = '搜索 · 药理学'; break;
      case '/settings': html = viewSettings(); title = '设置 · 药理学'; break;
      default:
        html = viewHome(); route.path = '/home';
    }
    document.title = title;
    document.body.dataset.view = route.path.slice(1);
    document.body.classList.toggle('focus-mode',
      (route.path === '/practice' && !!state.session) ||
      (route.path === '/recall' && !!state.recall && !state.recall.finished) ||
      (route.path === '/recite' && !!state.recite.session && !state.recite.session.finished));
    APP.innerHTML = html;
    setActiveNav(route.path);
    afterRender(route);
    StudyRoom.mount(APP,route.path,state);
  }
  function afterRender(route) {
    if (route.path === '/search') {
      var inp = document.getElementById('search-input');
      if (inp) {
        inp.value = ui.searchQuery;
        inp.addEventListener('input', function () { ui.searchQuery = this.value; renderSearchResults(); });
        if (ui.focusSearch) { try { inp.focus(); } catch (e) {} ui.focusSearch = false; }
      }
      renderSearchResults();
      return;
    }
    if (route.path === '/learn') {
      var sec = route.params.get('sec');
      if (sec != null) {
        var ch = route.params.get('ch');
        var el = document.getElementById('sec-' + ch + '-' + sec);
        if (el) {
          el.classList.add('flash');
          setTimeout(function () { try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); } }, 30);
          setTimeout(function () { el.classList.remove('flash'); }, 2000);
        }
      }
    }
  }

  // ---------- 事件 ----------
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    var ds = el.dataset;
    switch (act) {
      case 'to-home': go('#/home'); break;
      case 'resume': { var rkey = ds.key || (state.session && state.session.key); var rSes = (state.sessions && state.sessions[rkey]) || state.session; if (rSes) activateSession(rSes); break; }
      case 'continue-pool': continuePool(ds.pool); break;
      case 'start-pool-all': { var paList = poolList(ds.pool); var paIds = paList.map(function (q) { return q.id; }); if (ds.mode === 'random') paIds = shuffle(paIds); startSession(paIds, (POOL_LABEL[ds.pool] || ds.pool) + ' · ' + paList.length + ' 题' + (ds.mode === 'study' ? '背题' : ds.mode === 'random' ? '随机' : '顺序'), { kind: ds.pool, pool: ds.pool, key: ds.pool + '-all', study: ds.mode === 'study' }); break; }
      case 'start-pool-kind': { var pkMulti = ds.kind === 'multi'; var pkList = poolList(ds.pool).filter(function (q) { return isMulti(q) === pkMulti; }); var pkIds = pkList.map(function (q) { return q.id; }); if (ds.mode === 'random') pkIds = shuffle(pkIds); startSession(pkIds, (POOL_LABEL[ds.pool] || ds.pool) + ' · ' + (pkMulti ? '多选题' : '单选题') + ' ' + pkList.length + ' 题' + (ds.mode === 'study' ? '背题' : ds.mode === 'random' ? '随机' : '顺序'), { kind: ds.pool, pool: ds.pool, key: ds.pool + '-' + ds.kind, study: ds.mode === 'study' }); break; }
      case 'restart-session': { var rs = (state.sessions && state.sessions[ds.key]) || state.session; if (!rs) break; if (typeof window.confirm === 'function' && !window.confirm('重新开始本组？只清这一组的位置，其他题池进度保留，做题记录保留。')) break; startSession(rs.ids.slice(), rs.title, { kind: rs.kind, pool: rs.pool, key: rs.key, study: rs.study, exam: rs.exam, fresh: true, noPrefill: true }); break; }
      case 'start-all': startSession(shuffle(QUIZ.map(function (q) { return q.id; })), '全部随机自测', { kind: 'random', pool: 'quiz', key: 'quiz-all' }); break;
      case 'start-unseen': startUnseen(); break;
      case 'start-wrong': startWrong(ds.pool || ''); break;
      case 'start-star': startStars(); break;
      case 'start-diff': startDiff(ds.diff); break;
      case 'start-key': startKey(); break;
      case 'start-exam': startExam(); break;
      case 'start-ext': startExt(); break;
      case 'start-yati': startSession(shuffle((YATI.quiz||[]).map(function(q){return q.id;})), '押题 ' + (YATI.quiz||[]).length + ' 随机', { kind: 'yati', pool: 'yati', key: 'yati-all' }); break;
      case 'start-yati-order': startSession((YATI.quiz||[]).map(function(q){return q.id;}), '押题 ' + (YATI.quiz||[]).length + ' 顺序', { kind: 'yati', pool: 'yati', key: 'yati-all' }); break;
      case 'yati-jump': { var t=document.getElementById(ds.to); if(t) t.scrollIntoView({behavior:'smooth',block:'start'}); break; }
      case 'start-yati-study': startSession((YATI.quiz||[]).map(function(q){return q.id;}), '押题 ' + (YATI.quiz||[]).length + ' 背题', { kind: 'yati', pool: 'yati', key: 'yati-all', study: true }); break;
      case 'start-xt2': { var xl = (ds.kind === 'multi' ? (XT2.multi || []) : (XT2.single || [])); var xids = xl.map(function (q) { return q.id; }); if (ds.mode === 'random') xids = shuffle(xids); startSession(xids, '学习通2 · ' + (ds.kind === 'multi' ? '多选题' : '单选题') + (ds.mode === 'study' ? '背题' : ds.mode === 'random' ? '随机' : '顺序'), { kind: 'xuetong2', pool: 'xt2', key: 'xt2-' + ds.kind, study: ds.mode === 'study' }); break; }
      case 'start-yati-group': { var gq=(YATI.quiz||[]).filter(function(q){return (q.group||'其他')===ds.group;}); startSession(shuffle(gq.map(function(q){return q.id;})), '押题 · ' + ds.group, { kind: 'yati', pool: 'yati', key: 'yati-group-' + ds.group }); break; }
      case 'xxt-continue': continuePool('xxt'); break;
      case 'xxt-start': startSession(shuffle(XXT_QUIZ.map(function(q){return q.id;})), '学习通 · ' + XXT_QUIZ.length + ' 题随机', { kind: 'xxt', pool: 'xxt', key: 'xxt-all' }); break;
      case 'xxt-order': startSession(XXT_QUIZ.map(function(q){return q.id;}), '学习通 · ' + XXT_QUIZ.length + ' 题顺序', { kind: 'xxt', pool: 'xxt', key: 'xxt-all' }); break;
      case 'xxt-study': startSession(XXT_QUIZ.map(function(q){return q.id;}), '学习通 · ' + XXT_QUIZ.length + ' 题背题', { kind: 'xxt', pool: 'xxt', key: 'xxt-all', study: true }); break;
      case 'xxt-start-kind': { var kMulti = ds.kind === 'multi'; var kList = XXT_QUIZ.filter(function (q) { return isMulti(q) === kMulti; }); var kIds = kList.map(function (q) { return q.id; }); if (ds.mode === 'random') kIds = shuffle(kIds); startSession(kIds, '学习通 · ' + (kMulti ? '多选题' : '单选题') + ' ' + kList.length + ' 题' + (ds.mode === 'study' ? '背题' : ds.mode === 'random' ? '随机' : '顺序'), { kind: 'xxt', pool: 'xxt', key: 'xxt-' + ds.kind, study: ds.mode === 'study' }); break; }
      case 'xxt-start-sec': { var xs=XXT_SEC[ds.sec]; if(!xs)break; var xids=XXT_QUIZ.filter(function(q){return q.sec===xs.i;}).map(function(q){return q.id;}); startSession(shuffle(xids), '学习通 · ' + xs.title, { kind: 'xxt', pool: 'xxt', key: 'xxt-sec-' + xs.i }); break; }
      case 'xxt-study-sec': { var xs2=XXT_SEC[ds.sec]; if(!xs2)break; var xids2=XXT_QUIZ.filter(function(q){return q.sec===xs2.i;}).map(function(q){return q.id;}); startSession(xids2, '学习通 · ' + xs2.title + ' · 背题', { kind: 'xxt', pool: 'xxt', key: 'xxt-sec-' + xs2.i, study: true }); break; }
      case 'start-kp': { var selEl = document.getElementById('kp-select'); if (selEl) startKp(selEl.value); break; }
      case 'start-kp-name': startKp(ds.kp); break;
      case 'submit-multi': submitMulti(); break;
      case 'start-one': { var oneQ = byId.get(ds.id); startSession([ds.id], '单题练习', { kind: 'single', pool: poolOfQuestion(oneQ), key: 'single-' + ds.id, fresh: true, noPrefill: true }); break; }
      case 'start-chapter-quiz': startChapterQuiz(Number(ds.ch)); break;
      case 'start-chapter-study': startChapterStudy(Number(ds.ch)); break;
      case 'start-chapter-recall': startRecall({ ch: Number(ds.ch) }); break;
      case 'start-recall-all': startRecall({}); break;
      case 'open-kcard': go('#/learn?ch=' + ds.ch + '&sec=' + ds.sec); break;
      case 'open-recall-ch': startRecall({ ch: Number(ds.ch) }); break;
      case 'opt': pickOption(Number(ds.k)); break;
      case 'prev': {
        var s1 = state.session; if (!s1 || s1.idx <= 0) break;
        s1.idx--; s1.updatedAt = Date.now(); save(); render(); break;
      }
      case 'next': {
        var s2 = state.session; if (!s2) break;
        if (s2.idx >= s2.ids.length - 1) finishSession();
        else { s2.idx++; s2.updatedAt = Date.now(); save(); render(); window.scrollTo(0, 0); }
        break;
      }
      case 'star': {
        var qid = state.session ? state.session.ids[state.session.idx] : null;
        if (!qid) break;
        var at = state.stars.indexOf(qid);
        if (at >= 0) state.stars.splice(at, 1); else state.stars.push(qid);
        save(); render(); break;
      }
      case 'sheet': openSheet(); break;
      case 'close-sheet': closeSheet(); break;
      case 'jump': {
        var s3 = state.session; if (!s3) break;
        var j = Number(ds.idx);
        if (isFinite(j) && j >= 0 && j < s3.ids.length) { s3.idx = j; s3.updatedAt = Date.now(); save(); closeSheet(); render(); window.scrollTo(0, 0); }
        break;
      }
      case 'mode-quiz': {
        var s4 = state.session; if (!s4) break;
        s4.study = false; s4.updatedAt = Date.now(); save(); render(); break;
      }
      case 'mode-study': {
        var s5 = state.session; if (!s5) break;
        s5.study = true; s5.updatedAt = Date.now(); save(); render(); break;
      }
      case 'summary-quiz': {
        var g = state.lastGroup; if (!g) break;
        startSession(g.ids.slice(), g.title, { kind: 'again', pool: g.pool || poolOfIds(g.ids), key: g.key || sessionKeyFor(g.ids, g.kind, g.pool || poolOfIds(g.ids)) }); break;
      }
      case 'summary-again': {
        var g2 = state.lastGroup; if (!g2) break;
        startSession(g2.ids.slice(), g2.title + ' · 再来一遍', { kind: 'again', study: g2.study, pool: g2.pool || poolOfIds(g2.ids), key: g2.key || sessionKeyFor(g2.ids, g2.kind, g2.pool || poolOfIds(g2.ids)) }); break;
      }
      case 'summary-wrong': {
        var g3 = state.lastGroup; if (!g3) break;
        var bids = g3.ids.filter(function (id) { return g3.answers[id] && !g3.answers[id].correct; });
        if (!bids.length) { toast('本组没有错题'); break; }
        startSession(bids, g3.title + ' · 本组错题', { kind: 'again', pool: 'wrong', key: 'wrong-summary' }); break;
      }
      case 'recall-reveal': {
        var r1 = state.recall; if (!r1 || r1.finished) break;
        r1.revealed = true; save(); render(); break;
      }
      case 'recall-known': recallMark(true); break;
      case 'recall-missed': recallMark(false); break;
      case 'recall-retry': recallRetry(); break;
      case 'recite-all': startRecite(reciteIds(null), '全部背诵卡', {}); break;
      case 'recite-unknown': startRecite(reciteUnknownIds(), '没记住的背诵卡', {}); break;
      case 'recite-ch': {
        var rch = Number(ds.ch);
        var rchObj = chByI.get(rch);
        if (!rchObj) break;
        startRecite(reciteIds(rch), '第 ' + rch + ' 章 · ' + rchObj.tab + ' · 背诵', { ch: rch });
        break;
      }
      case 'recite-reveal': {
        var rs1 = state.recite.session; if (!rs1 || rs1.finished) break;
        rs1.revealed = true; save(); render(); break;
      }
      case 'recite-known': reciteMark(true); break;
      case 'recite-missed': reciteMark(false); break;
      case 'recite-again': reciteAgain(); break;
      case 'recite-hub': reciteToHub(); break;
      case 'toggle-explain': {
        var det = el.closest ? el.closest('details.explain') : null;
        explainState = { qid: ds.id, open: det ? !det.open : true };
        break;
      }
      case 'toggle-auto-explain':
        state.settings.autoExplain = !state.settings.autoExplain; save(); render(); break;
      case 'theme': state.settings.theme = ds.val; save(); applySettings(); render(); break;
      case 'font': state.settings.font = ds.val; save(); applySettings(); render(); break;
      case 'export': exportState(); break;
      case 'import': {
        var input = document.getElementById('import-file');
        if (input) { input.value = ''; input.click(); }
        break;
      }
      case 'reset': resetProgress(); break;
      case 'clear-visited': {
        if (!window.confirm('确定清除所有章节的「已看过」标记吗？做题、错题本和背诵记录不受影响。')) break;
        state.visited = {};
        save(); render(); toast('已清除已看过标记');
        break;
      }
      case 'print': try { window.print(); } catch (e) {} break;
    }
  });

  // 题号面板：点背景或关闭按钮已在 data-act 里；这里处理 Esc
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '');
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (e.key === 'Escape') { closeSheet(); return; }
    if (typing) return;
    var route = parseHash();
    if (route.path === '/practice' && state.session) {
      var s = state.session;
      if (/^[1-5]$/.test(e.key) || /^[a-eA-E]$/.test(e.key)) {
        var k = /^[1-5]$/.test(e.key) ? Number(e.key) - 1 : 'abcde'.indexOf(e.key.toLowerCase());
        var q = byId.get(s.ids[s.idx]);
        if (q && k >= 0 && k < q.options.length && !s.study && !s.answered[q.id]) { e.preventDefault(); pickOption(k); }
        return;
      }
      if (e.key === 'ArrowLeft') { if (s.idx > 0) { s.idx--; s.updatedAt = Date.now(); save(); render(); } e.preventDefault(); return; }
      if (e.key === 'ArrowRight') { if (s.idx >= s.ids.length - 1) finishSession(); else { s.idx++; s.updatedAt = Date.now(); save(); render(); window.scrollTo(0, 0); } e.preventDefault(); return; }
    } else if (route.path === '/recite' && state.recite.session && !state.recite.session.finished) {
      var rsc = state.recite.session;
      var onReciteControl = e.target && e.target.closest && e.target.closest('button, a');
      if ((e.key === ' ' || e.key === 'Enter') && !onReciteControl) {
        e.preventDefault();
        if (!rsc.revealed) { rsc.revealed = true; save(); render(); }
        return;
      }
      if (rsc.revealed && (e.key === '1' || e.key === '2')) {
        e.preventDefault();
        reciteMark(e.key === '1');
      }
    } else if (route.path === '/recall' && state.recall && !state.recall.finished) {
      var onControl = e.target && e.target.closest && e.target.closest('button, a');
      if ((e.key === ' ' || e.key === 'Enter') && !onControl) {
        e.preventDefault();
        if (!state.recall.revealed) { state.recall.revealed = true; save(); render(); }
        return;
      }
      if (state.recall.revealed && (e.key === '1' || e.key === '2')) {
        e.preventDefault();
        recallMark(e.key === '1');
      }
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'import-file') importStateFromFile(e.target.files && e.target.files[0]);
  });

  window.addEventListener('hashchange', function () {
    render();
    var r = parseHash();
    if (r.path === '/learn' && r.params.get('sec') != null) return;
    window.scrollTo(0, 0);
  });

  // 启动
  // 离线单文件里没有 ../学习站，返回按钮就直接指向线上总站
  if (location.protocol === 'file:') {
    var hubBack = document.querySelector('.hub-back-link');
    if (hubBack) hubBack.setAttribute('href', 'https://hana0-byt.github.io/yufang-quiz/');
  }
  applySettings();
  render();
})();
