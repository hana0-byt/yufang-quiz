/* 预防医学刷题 · 应用逻辑（无依赖，进度保存在浏览器 localStorage） */
(function () {
  'use strict';

  // ---------- 基础 ----------
  var DATA = window.QUIZ_DATA || [];
  var CHAPTERS = window.QUIZ_CHAPTERS || [];
  var META = window.QUIZ_META || { version: '1.0.0', updatedAt: '' };
  META = Object.assign({}, META, {version:'2.0.0'});
  var LEGACY = window.QUIZ_LEGACY_MAP || {};
  var KNOW = window.YUFANG_KNOWLEDGE || { chapters: [] };
  var KNOW_BY_CI = {};
  (KNOW.chapters || []).forEach(function (c) { KNOW_BY_CI[Number(c.ci)] = c; });
  var knowMasked = false;
  var knowOpen = {};
  var knowCurrentCi = null;
  var byId = new Map(DATA.map(function (q) { return [q.id, q]; }));
  // 学习通作业题：独立题库（id 带 xt- 前缀），记录与预防 397 题分开存
  var XT_DATA = window.XUETONG_DATA || [];
  var XT_CHAPTERS = window.XUETONG_CHAPTERS || [];
  var xtById = new Map(XT_DATA.map(function (q) { return [q.id, q]; }));
  var allById = new Map(DATA.concat(XT_DATA).map(function (q) { return [q.id, q]; }));
  function isXtId(id) { return xtById.has(id); }
  function qChapterTitle(q) { return q.ctitle || chOf(q.ci).title; }
  var APP = document.getElementById('app');
  var KEY = 'yufang-quiz-v2';
  var reviewWrongOnly = false;
  var explainState = null; // {qid, open} 本题解析展开状态，换题重置（刷题默认收起，背题默认展开）
  var ANNO_COLORS = ['#1f2937', '#c0392b', '#2563eb', '#0f766e', '#d97706', '#f4d03f'];
  var ANNO_SIZES = [1.8, 3.2, 5.2];
  var annoOn = false;
  var annoUndo = {};
  var annoLastLayer = {};
  var noteSaveTimer = null;
  var annoObservers = [];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function fmtDur(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  function fmtDate(ts) {
    var d = new Date(ts);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function chOf(ci) { return CHAPTERS[ci - 1] || { title: '第 ' + ci + ' 章', name: '' }; }
  function mapId(id) {
    var k = String(id);
    if (allById.has(k)) return k;
    if (LEGACY[k] && byId.has(LEGACY[k])) return LEGACY[k];
    return null;
  }

  // ---------- 图标 ----------
  var ICONS = {
    shuffle: '<path d="M3 7h3.5c4 0 5 10 9 10H20"/><path d="M3 17h3.5c1.6 0 2.7-1.5 3.6-3.2M13.4 8.2C14.4 7.4 15.5 7 16.8 7H20"/><path d="m17.5 4.5 2.5 2.5-2.5 2.5M17.5 14.5l2.5 2.5-2.5 2.5"/>',
    clipboard: '<path d="M9 4h6a1 1 0 0 1 1 1v1h1.5A1.5 1.5 0 0 1 19 7.5v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-12A1.5 1.5 0 0 1 6.5 6H8V5a1 1 0 0 1 1-1Z"/><path d="M9 12h6M9 16h4"/>',
    book: '<path d="M4 5.5c3-1 5.5-.8 8 1 2.5-1.8 5-2 8-1V19c-3-1-5.5-.8-8 1-2.5-1.8-5-2-8-1V5.5Z"/><path d="M12 6.5V20"/>',
    bookmark: '<path d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4L5.5 20V5.5a1 1 0 0 1 1-1Z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    play: '<path d="M8 5.5v13l11-6.5-11-6.5Z"/>',
    left: '<path d="m14.5 5-7 7 7 7"/>',
    right: '<path d="m9.5 5 7 7-7 7"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    pen: '<path d="M4 20l4.2-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z"/><path d="m14.5 6.5 3 3"/>',
    highlighter: '<path d="m8.5 14.5 7-7 2.8 2.8-7 7-3.8.9.9-3.7Z"/><path d="M4 20h16"/>',
    eraser: '<path d="m6.5 16.5 9-9a2 2 0 0 1 2.8 0l1.7 1.7a2 2 0 0 1 0 2.8l-7 7H9l-2.5-2.5Z"/><path d="m10 13 4.5 4.5"/>',
    undo: '<path d="m9 7-4.5 4.5L9 16"/><path d="M4.5 11.5h9.2a5.3 5.3 0 0 1 0 10.6H9"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M7 7l.9 13h8.2L17 7M10 11v6M14 11v6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 6.5"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; }

  // ---------- 状态 ----------
  function defaultState() {
    return {
      v: 2,
      records: {},        // id -> {sel, correct, streak, inWrong, mastered}（最近一次作答）
      knowledge: {},      // 章节号 -> 背完时间戳
      session: null,      // 进行中的练习
      random: {},         // {all:{ids,idx}} 随机顺序与断点
      chapters: {},       // {章节名|all:{idx,filter,title}}
      unseen: {},         // {all:{ids,idx}} 只刷未做过的
      custom: { chapters: [], ids: [], idx: 0 }, // 自选章节：勾选的章节名 + 混合顺序与断点
      exams: [],          // 最近成绩 [{at,score,good,total,accuracy}]
      examActive: null,   // 进行中的模拟考试
      lastExam: null,     // 上一次交卷的详情（成绩页回看）
      lastGroup: null,    // 最近一组小结
      stars: [],
      daily: {},          // 日期 -> [id]（当天做过的题）
      settings: {
        theme: 'auto', font: 'standard', autoNext: false, autoExplain: false, examCount: 50, examMinutes: 60,
        anno: { tool: 'pen', penColor: '#1f2937', hiColor: '#f4d03f', size: 1 }
      },
      anno: {},           // id -> { strokes:[题目区], noteStrokes:[手写笔记区], note:'…' }（学习通题目 id 带 xt- 前缀，不冲突）
      xt: { records: {}, chapters: {}, random: null, stars: [] } // 学习通作业题的独立记录
    };
  }

  function normalizeState(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;

    // 作答记录（兼容旧版：id 是 0..396 的数字索引）
    if (raw.records && typeof raw.records === 'object') {
      Object.keys(raw.records).forEach(function (oldId) {
        var id = mapId(oldId);
        var r = raw.records[oldId];
        if (!id || isXtId(id) || !r || typeof r !== 'object') return;
        var q = byId.get(id);
        var sel = String(r.sel || '').replace(/[^A-E]/g, '').slice(0, 1);
        if (!sel || !q.options[sel]) return;
        var rec = {
          sel: sel,
          correct: sel === q.answer,
          streak: clamp(+r.streak || 0, 0, 2),
          inWrong: !!r.inWrong,
          mastered: !!r.mastered
        };
        if (rec.mastered) rec.inWrong = false;
        s.records[id] = rec;
      });
    }

    // 练习会话
    if (raw.session && Array.isArray(raw.session.ids)) {
      var ids = raw.session.ids.map(mapId).filter(Boolean);
      if (ids.length) {
        var ss = {
          ids: ids,
          idx: clamp(+raw.session.idx || 0, 0, ids.length - 1),
          title: String(raw.session.title || '继续刷题'),
          kind: raw.session.kind || '',
          filter: 'all',
          counted: {},
          startedAt: +raw.session.startedAt || Date.now()
        };
        if (raw.session.chapter) ss.chapter = String(raw.session.chapter);
        ss.bank = ids.some(isXtId) ? 'xt' : '';
        if (raw.session.study) ss.study = true;
        if (raw.session.fresh) ss.fresh = true;
        ss.pending = {};
        Object.entries(raw.session.pending||{}).forEach(function(pair){
          var id=mapId(pair[0]), q=allById.get(id);
          if(q && ids.includes(id) && isMultiQ(q)) ss.pending[id]=cleanSel(pair[1],q);
        });
        ss.attempts = {};
        if (raw.session.attempts && typeof raw.session.attempts === 'object') {
          Object.keys(raw.session.attempts).forEach(function (oldId) {
            var id = mapId(oldId);
            var a = raw.session.attempts[oldId];
            if (!id || !a || typeof a !== 'object') return;
            var sel = cleanSel(a.sel, allById.get(id));
            if (sel) ss.attempts[id] = { sel: sel, correct: sel === sortSel(allById.get(id).answer) };
          });
        }
        if (raw.session.counted && typeof raw.session.counted === 'object') {
          Object.keys(raw.session.counted).forEach(function (oldId) {
            var id = mapId(oldId);
            if (id) ss.counted[id] = { inc: !!(raw.session.counted[oldId] && raw.session.counted[oldId].inc) };
          });
        }
        s.session = ss;
      }
    }

    // 随机 / 未做顺序
    ['random', 'unseen'].forEach(function (key) {
      if (!raw[key] || typeof raw[key] !== 'object') return;
      Object.keys(raw[key]).forEach(function (f) {
        var v = raw[key][f];
        if (!v || !Array.isArray(v.ids)) return;
        var vids = v.ids.map(mapId).filter(Boolean);
        if (vids.length) s[key][f] = { ids: vids, idx: clamp(+v.idx || 0, 0, vids.length - 1) };
      });
    });

    // 各章断点
    if (raw.chapters && typeof raw.chapters === 'object') {
      Object.keys(raw.chapters).forEach(function (k) {
        var v = raw.chapters[k] || {};
        var name = String(v.title || k.split('|')[0]);
        if (!CHAPTERS.some(function (c) { return c.name === name; })) return;
        s.chapters[chapterKey(name)] = { idx: Math.max(0, +v.idx || 0), filter: 'all', title: name };
      });
    }

    // 自选章节
    if (raw.custom && typeof raw.custom === 'object') {
      var cset = {};
      (Array.isArray(raw.custom.chapters) ? raw.custom.chapters : []).forEach(function (n) {
        if (CHAPTERS.some(function (c) { return c.name === n; })) cset[n] = true;
      });
      s.custom.chapters = CHAPTERS.filter(function (c) { return cset[c.name]; }).map(function (c) { return c.name; });
      var cids = (Array.isArray(raw.custom.ids) ? raw.custom.ids : []).map(mapId).filter(Boolean);
      s.custom.ids = cids;
      s.custom.idx = cids.length ? clamp(+raw.custom.idx || 0, 0, cids.length - 1) : 0;
    }

    // 考试成绩
    if (Array.isArray(raw.exams)) {
      s.exams = raw.exams.map(function (e) {
        e = e || {};
        return { at: +e.at || 0, score: +e.score || 0, good: +e.good || 0, total: +e.total || 0, accuracy: +e.accuracy || 0 };
      }).filter(function (e) { return e.at > 0; }).slice(0, 10);
    }

    // 进行中的考试（过期作废，和旧版一致）
    if (raw.examActive && Array.isArray(raw.examActive.ids)) {
      var ea = raw.examActive;
      var eids = ea.ids.map(mapId).filter(Boolean);
      var notExpired = !ea.deadline || +ea.deadline > Date.now();
      if (eids.length && notExpired) {
        var ex = {
          ids: eids,
          answers: {},
          marked: {},
          idx: clamp(+ea.idx || 0, 0, eids.length - 1),
          startedAt: +ea.startedAt || Date.now(),
          deadline: +ea.deadline || 0,
          minutes: +ea.minutes || 0
        };
        if (ea.answers && typeof ea.answers === 'object') {
          Object.keys(ea.answers).forEach(function (oldId) {
            var id = mapId(oldId);
            var sel = String(ea.answers[oldId] || '').replace(/[^A-E]/g, '').slice(0, 1);
            if (id && sel && byId.get(id).options[sel]) ex.answers[id] = sel;
          });
        }
        if (ea.marked && typeof ea.marked === 'object') {
          Object.keys(ea.marked).forEach(function (oldId) {
            var id = mapId(oldId);
            if (id && ea.marked[oldId]) ex.marked[id] = true;
          });
        }
        s.examActive = ex;
      }
    }

    // 上次考试详情
    if (raw.lastExam && Array.isArray(raw.lastExam.ids)) {
      var le = raw.lastExam;
      var lids = le.ids.map(mapId).filter(Boolean);
      if (lids.length) {
        var last = {
          ids: lids, answers: {}, marked: {},
          score: +le.score || 0, good: +le.good || 0, bad: +le.bad || 0, none: +le.none || 0,
          markedCount: +le.markedCount || 0, accuracy: +le.accuracy || 0, usedMin: +le.usedMin || 0,
          auto: !!le.auto, at: +le.at || 0,
          weak: Array.isArray(le.weak) ? le.weak.filter(function (c) { return c && c.name; }) : []
        };
        if (le.answers && typeof le.answers === 'object') {
          Object.keys(le.answers).forEach(function (oldId) {
            var id = mapId(oldId);
            if (id) last.answers[id] = le.answers[oldId];
          });
        }
        if (le.marked && typeof le.marked === 'object') {
          Object.keys(le.marked).forEach(function (oldId) {
            var id = mapId(oldId);
            if (id && le.marked[oldId]) last.marked[id] = true;
          });
        }
        s.lastExam = last;
      }
    }

    // 本组小结
    if (raw.lastGroup && Array.isArray(raw.lastGroup.ids)) {
      var lg = raw.lastGroup;
      var gids = lg.ids.map(mapId).filter(Boolean);
      if (gids.length) {
        s.lastGroup = {
          ids: gids, title: String(lg.title || '本组'), kind: lg.kind || '',
          filter: 'all', chapter: lg.chapter || null, study: !!lg.study,
          fresh: !!lg.fresh, attempts: {}, bank: gids.some(isXtId) ? 'xt' : ''
        };
        if (lg.attempts && typeof lg.attempts === 'object') {
          Object.keys(lg.attempts).forEach(function (oldId) {
            var id = mapId(oldId);
            var a = lg.attempts[oldId];
            if (!id || !a || typeof a !== 'object') return;
            var sel = cleanSel(a.sel, allById.get(id));
            if (sel) s.lastGroup.attempts[id] = { sel: sel, correct: sel === sortSel(allById.get(id).answer) };
          });
        }
      }
    }

    // 收藏
    if (Array.isArray(raw.stars)) {
      s.stars = raw.stars.map(mapId).filter(function (id) { return id && !isXtId(id); }).filter(function (id, i, arr) { return arr.indexOf(id) === i; });
    }

    // 知识点背诵记录
    if (raw.knowledge && typeof raw.knowledge === 'object') {
      Object.keys(raw.knowledge).forEach(function (k) {
        var ci = Number(k);
        if (CHAPTERS.some(function (c) { return c.i === ci; }) && raw.knowledge[k]) {
          s.knowledge[ci] = Number(raw.knowledge[k]) || true;
        }
      });
    }

    // 批注与知识点笔记
    if (raw.anno && typeof raw.anno === 'object') {
      function cleanStrokes(list) {
        var out = [];
        if (!Array.isArray(list)) return out;
        list.slice(0, 3000).forEach(function (st) {
          if (!st || typeof st !== 'object' || !Array.isArray(st.p)) return;
          var pts = [];
          for (var i = 0; i + 1 < st.p.length && pts.length < 6000; i += 2) {
            var px = +st.p[i], py = +st.p[i + 1];
            if (!isFinite(px) || !isFinite(py)) continue;
            pts.push(clamp(px, 0, 1), clamp(py, 0, 1));
          }
          if (pts.length < 2) return;
          var col = (typeof st.c === 'string' && ANNO_COLORS.indexOf(st.c) >= 0) ? st.c : '#1f2937';
          out.push({
            t: st.t === 'hi' ? 'hi' : 'pen',
            c: col,
            w: clamp(+st.w || 2, 0.5, 30),
            p: pts
          });
        });
        return out;
      }
      Object.keys(raw.anno).forEach(function (oldId) {
        var id = mapId(oldId);
        var a = raw.anno[oldId];
        if (!id || !a || typeof a !== 'object') return;
        var strokes = cleanStrokes(a.strokes);
        var noteStrokes = cleanStrokes(a.noteStrokes);
        var note = typeof a.note === 'string' ? a.note.slice(0, 4000) : '';
        if (strokes.length || noteStrokes.length || note) {
          s.anno[id] = { strokes: strokes, noteStrokes: noteStrokes, note: note };
        }
      });
    }

    // 每日做题
    if (raw.daily && typeof raw.daily === 'object') {
      Object.keys(raw.daily).forEach(function (d) {
        var arr = raw.daily[d];
        if (!Array.isArray(arr)) return;
        var mapped = arr.map(mapId).filter(function (id) { return id && !isXtId(id); }).filter(function (id, i, a) { return a.indexOf(id) === i; });
        if (mapped.length) s.daily[d] = mapped;
      });
    }

    // 学习通作业题（独立记录）
    if (raw.xt && typeof raw.xt === 'object') {
      var xr = raw.xt;
      if (xr.records && typeof xr.records === 'object') {
        Object.keys(xr.records).forEach(function (id) {
          var q = xtById.get(id);
          var r = xr.records[id];
          if (!q || !r || typeof r !== 'object') return;
          var sel = cleanSel(r.sel, q);
          if (!sel) return;
          var rec = {
            sel: sel, correct: sel === sortSel(q.answer),
            streak: clamp(+r.streak || 0, 0, 2),
            inWrong: !!r.inWrong, mastered: !!r.mastered
          };
          if (rec.mastered) rec.inWrong = false;
          s.xt.records[id] = rec;
        });
      }
      if (xr.chapters && typeof xr.chapters === 'object') {
        Object.keys(xr.chapters).forEach(function (name) {
          if (!XT_CHAPTERS.some(function (c) { return c.name === name; })) return;
          s.xt.chapters[name] = { idx: Math.max(0, +(xr.chapters[name] || {}).idx || 0) };
        });
      }
      if (xr.random && Array.isArray(xr.random.ids)) {
        var xids = xr.random.ids.filter(isXtId);
        if (xids.length) s.xt.random = { ids: xids, idx: clamp(+xr.random.idx || 0, 0, xids.length - 1) };
      }
      if (Array.isArray(xr.stars)) {
        s.xt.stars = xr.stars.filter(isXtId).filter(function (id, i, arr) { return arr.indexOf(id) === i; });
      }
    }

    // 设置
    if (raw.settings && typeof raw.settings === 'object') {
      s.settings = Object.assign({}, s.settings, raw.settings);
      if (['auto', 'light', 'dark'].indexOf(s.settings.theme) < 0) s.settings.theme = 'auto';
      if (['standard', 'large'].indexOf(s.settings.font) < 0) s.settings.font = 'standard';
      s.settings.autoNext = !!s.settings.autoNext;
      s.settings.autoExplain = !!s.settings.autoExplain;
      s.settings.examCount = clamp(+s.settings.examCount || 50, 1, DATA.length);
      s.settings.examMinutes = clamp(+s.settings.examMinutes || 0, 0, 300);
      var an = (s.settings.anno && typeof s.settings.anno === 'object') ? s.settings.anno : {};
      if (['pen', 'hi', 'eraser'].indexOf(an.tool) < 0) an.tool = 'pen';
      if (ANNO_COLORS.indexOf(an.penColor) < 0) an.penColor = '#1f2937';
      if (ANNO_COLORS.indexOf(an.hiColor) < 0) an.hiColor = '#f4d03f';
      an.size = clamp(+an.size || 0, 0, 2);
      s.settings.anno = { tool: an.tool, penColor: an.penColor, hiColor: an.hiColor, size: an.size };
    }
    return s;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }
  var state = loadState();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 空间不足或被禁用时静默 */ }
  }

  // ---------- 统计 ----------
  function record(id) {
    if (isXtId(id)) return (state.xt && state.xt.records[id]) || null;
    return state.records[id] || null;
  }
  function xtWrongIds() {
    return XT_DATA.filter(function (q) { var r = record(q.id); return !!(r && r.inWrong); }).map(function (q) { return q.id; });
  }
  function xtWrongCounts() {
    var wrong = 0, consolidating = 0, mastered = 0;
    XT_DATA.forEach(function (q) {
      var r = record(q.id); if (!r) return;
      if (r.inWrong) { if ((r.streak || 0) >= 1) consolidating++; else wrong++; }
      if (r.mastered) mastered++;
    });
    return { wrong: wrong, consolidating: consolidating, book: wrong + consolidating, mastered: mastered };
  }
  function xtChapterStats() {
    return XT_CHAPTERS.map(function (ch) {
      var total = 0, done = 0, good = 0;
      XT_DATA.forEach(function (q) {
        if (q.ci !== ch.i) return;
        total++;
        var r = record(q.id);
        if (r) { done++; if (r.correct) good++; }
      });
      return { ci: ch.i, name: ch.name, title: ch.title, total: total, done: done, good: good };
    });
  }
  function xtSavedChapterIdx(name, total) {
    var c = state.xt && state.xt.chapters && state.xt.chapters[name];
    if (!c || typeof c.idx !== 'number' || !total) return null;
    return clamp(c.idx, 0, total - 1);
  }
  function wrongIds() {
    return DATA.filter(function (q) { var r = record(q.id); return !!(r && r.inWrong); }).map(function (q) { return q.id; });
  }
  function wrongCounts() {
    var wrong = 0, consolidating = 0, mastered = 0;
    DATA.forEach(function (q) {
      var r = record(q.id); if (!r) return;
      if (r.inWrong) { if ((r.streak || 0) >= 1) consolidating++; else wrong++; }
      if (r.mastered) mastered++;
    });
    return { wrong: wrong, consolidating: consolidating, book: wrong + consolidating, mastered: mastered };
  }
  function unseenIds() {
    return DATA.filter(function (q) { return !record(q.id); }).map(function (q) { return q.id; });
  }
  function countRecorded(ids) {
    var n = 0;
    ids.forEach(function (id) { if (record(id)) n++; });
    return n;
  }
  function chapterStats() {
    return CHAPTERS.map(function (ch) {
      var total = 0, done = 0, good = 0;
      DATA.forEach(function (q) {
        if (q.ci !== ch.i) return;
        total++;
        var r = record(q.id);
        if (r) { done++; if (r.correct) good++; }
      });
      return { ci: ch.i, name: ch.name, title: ch.title, total: total, done: done, good: good, acc: done ? Math.round(good / done * 100) : null };
    });
  }
  function knowChapterData(ci) { return KNOW_BY_CI[Number(ci)] || null; }
  function knowSectionCount(kc) { return kc ? (kc.sections || []).length : 0; }
  function knowPointCount(ci) {
    var kc = knowChapterData(ci), n = 0;
    if (kc) (kc.sections || []).forEach(function (s) { n += (s.points || []).length; });
    return n;
  }
  function knowTotalPoints() {
    var n = 0;
    CHAPTERS.forEach(function (c) { n += knowPointCount(c.i); });
    return n;
  }
  function knowReadCount() {
    var n = 0;
    CHAPTERS.forEach(function (c) { if (state.knowledge[c.i]) n++; });
    return n;
  }
  function markDaily(id) {
    var k = todayKey();
    if (!Array.isArray(state.daily[k])) state.daily[k] = [];
    if (state.daily[k].indexOf(id) < 0) state.daily[k].push(id);
  }
  function todayCount() { return (state.daily[todayKey()] || []).length; }
  function last7() {
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      var k = dateKey(d);
      out.push({ key: k, label: '周' + '日一二三四五六'[d.getDay()], count: (state.daily[k] || []).length, today: i === 0 });
    }
    return out;
  }
  function streakDays() {
    var d = new Date();
    var n = 0;
    if (!(state.daily[todayKey()] || []).length) d.setDate(d.getDate() - 1);
    while ((state.daily[dateKey(d)] || []).length > 0) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function poolIds() { return DATA.map(function (q) { return q.id; }); }
  function chapterKey(name) { return name + '|all'; }
  function savedRandom() {
    var s = state.random && state.random.all;
    if (!s || !Array.isArray(s.ids) || !s.ids.length) return null;
    var seen = {}, ids = [];
    s.ids.forEach(function (id) {
      if (byId.has(id) && !seen[id]) { seen[id] = 1; ids.push(id); }
    });
    if (!ids.length) return null;
    var missing = DATA.filter(function (q) { return !seen[q.id]; }).map(function (q) { return q.id; });
    if (missing.length) ids = ids.concat(shuffle(missing));
    var idx = clamp(+s.idx || 0, 0, ids.length - 1);
    if (ids.length !== s.ids.length || idx !== s.idx) {
      state.random.all = { ids: ids, idx: idx };
      save();
    }
    return state.random.all;
  }
  function savedChapterIdx(name, total) {
    var c = state.chapters && state.chapters[chapterKey(name)];
    if (!c || typeof c.idx !== 'number' || !total) return null;
    return clamp(c.idx, 0, total - 1);
  }

  // ---------- 路由 ----------
  function currentPath() {
    var h = location.hash || '#/home';
    return h.replace(/^#/, '').split('?')[0] || '/home';
  }
  function hashParam(name) {
    var i = (location.hash || '').indexOf('?');
    if (i < 0) return null;
    try { return new URLSearchParams(location.hash.slice(i + 1)).get(name); } catch (e) { return null; }
  }
  function go(hash) {
    if (location.hash === hash) { render(); window.scrollTo(0, 0); }
    else location.hash = hash;
  }
  function setActiveNav(path) {
    var map = {
      '/home': 'home', '/practice': 'home', '/summary': 'home',
      '/wrong': 'wrong', '/starred': 'wrong', '/report': 'stats', '/stats': 'stats',
      '/exam': 'exam', '/exam/result': 'exam', '/settings': 'settings', '/search': 'search',
      '/knowledge': 'knowledge', '/xuetong': 'home'
    };
    var active = map[path] || '';
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) {
      a.classList.toggle('active', a.getAttribute('data-nav') === active);
    });
  }

  // ---------- 练习会话 ----------
  var pendingGo = null;
  var autoNextTimer = null;
  var toastTimer = null;

  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2100);
  }
  function cancelAutoNext() {
    if (autoNextTimer) { clearTimeout(autoNextTimer); autoNextTimer = null; }
  }

  function persistSession() {
    var s = state.session;
    if (s && !s.study && s.bank === 'xt') {
      if (s.kind === 'random') state.xt.random = { ids: s.ids.slice(), idx: s.idx };
      else if (s.kind === 'chapter' && s.chapter) state.xt.chapters[s.chapter] = { idx: s.idx };
    } else if (s && !s.study) {
      if (s.kind === 'random') state.random.all = { ids: s.ids.slice(), idx: s.idx };
      else if (s.kind === 'unseen') state.unseen.all = { ids: s.ids.slice(), idx: s.idx };
      else if (s.kind === 'custom') { state.custom.ids = s.ids.slice(); state.custom.idx = s.idx; }
      else if (s.kind === 'chapter' && s.chapter) {
        state.chapters[chapterKey(s.chapter)] = { idx: s.idx, filter: 'all', title: s.chapter };
      }
    }
    save();
  }

  function startSession(ids, title, opts) {
    opts = opts || {};
    if (!ids || !ids.length) { toast('没有可刷的题'); return; }
    cancelAutoNext();
    state.session = {
      ids: ids.slice(),
      idx: clamp(opts.idx || 0, 0, ids.length - 1),
      title: title || '继续刷题',
      kind: opts.kind || '',
      bank: (ids.length && isXtId(ids[0])) ? 'xt' : '',
      study: !!opts.study,
      fresh: !!opts.fresh,
      attempts: {},
      filter: 'all',
      counted: {},
      startedAt: Date.now()
    };
    if (opts.chapter) state.session.chapter = opts.chapter;
    persistSession();
    go('#/practice');
  }

  function doRandom() {
    var saved = savedRandom();
    if (saved) startSession(saved.ids, '全部随机', { kind: 'random', idx: saved.idx });
    else startSession(shuffle(poolIds()), '全部随机', { kind: 'random', idx: 0, fresh: true });
  }
  function doReshuffle() {
    if (!savedRandom()) return;
    if (!window.confirm('会重新打乱全部 ' + DATA.length + ' 题的顺序并从第 1 题开始刷。已做记录和错题本不会清掉。')) return;
    startSession(shuffle(poolIds()), '全部随机', { kind: 'random', idx: 0, fresh: true });
  }
  function doWrong() {
    var ids = wrongIds();
    if (!ids.length) { toast('错题本是空的，去刷几题吧'); return; }
    startSession(ids, '错题本', { kind: 'wrong', fresh: true });
  }
  function doUnseen() {
    var saved = state.unseen && state.unseen.all;
    if (saved && saved.ids && saved.ids.length) {
      var ids = saved.ids.filter(function (id) { return byId.has(id); });
      var allDone = ids.length > 0 && ids.every(function (id) { return !!record(id); });
      if (ids.length && !allDone) {
        startSession(ids, '只刷未做过的', { kind: 'unseen', idx: Math.min(saved.idx || 0, ids.length - 1) });
        return;
      }
    }
    var fresh = shuffle(unseenIds());
    if (!fresh.length) { toast('没有未做过的题了'); return; }
    startSession(fresh, '只刷未做过的', { kind: 'unseen', idx: 0, fresh: true });
  }
  function startChapterByName(name, forceIdx, fresh) {
    var ch = null;
    CHAPTERS.forEach(function (c) { if (c.name === name) ch = c; });
    if (!ch) return;
    var ids = DATA.filter(function (q) { return q.ci === ch.i; }).map(function (q) { return q.id; });
    var saved = savedChapterIdx(name, ids.length);
    var idx = forceIdx != null ? forceIdx : (saved == null ? 0 : saved);
    startSession(ids, name, { kind: 'chapter', chapter: name, idx: idx, fresh: !!fresh });
  }
  function restartChapter(name) {
    if (!window.confirm('会从第 1 题重新开始「' + name + '」。已做记录和错题本不会清掉，只重置本章的断点位置。')) return;
    startChapterByName(name, 0, true);
  }
  function startStudyChapterByName(name) {
    var ch = null;
    CHAPTERS.forEach(function (c) { if (c.name === name) ch = c; });
    if (!ch) return;
    var ids = DATA.filter(function (q) { return q.ci === ch.i; }).map(function (q) { return q.id; });
    startSession(ids, name, { kind: 'chapter', chapter: name, idx: 0, study: true });
  }
  function customChapterIds(names) {
    var cis = {};
    CHAPTERS.forEach(function (c) { if (names.indexOf(c.name) >= 0) cis[c.i] = true; });
    return DATA.filter(function (q) { return cis[q.ci]; }).map(function (q) { return q.id; });
  }
  function toggleCustomChapter(name) {
    var list = state.custom.chapters.slice();
    var i = list.indexOf(name);
    if (i >= 0) list.splice(i, 1); else list.push(name);
    state.custom.chapters = CHAPTERS.filter(function (c) { return list.indexOf(c.name) >= 0; }).map(function (c) { return c.name; });
    save(); render();
  }
  function setCustomAll(on) {
    state.custom.chapters = on ? CHAPTERS.map(function (c) { return c.name; }) : [];
    save(); render();
  }
  function startCustom(study, reshuffle) {
    var names = state.custom.chapters;
    if (!names.length) { toast('先勾选至少一个章节'); return; }
    var pool = customChapterIds(names);
    var title = '自选章节 · ' + names.length + ' 章';
    if (study) {
      startSession(pool, title, { kind: 'custom', idx: 0, study: true });
      return;
    }
    var saved = state.custom.ids.filter(function (id) { return pool.indexOf(id) >= 0; });
    if (!reshuffle && saved.length === pool.length && pool.length) {
      startSession(saved, title, { kind: 'custom', idx: clamp(state.custom.idx || 0, 0, saved.length - 1) });
    } else {
      startSession(shuffle(pool), title, { kind: 'custom', idx: 0, fresh: true });
    }
  }
  // ---------- 学习通作业题入口 ----------
  function doXtRandom() {
    var saved = state.xt.random;
    if (saved && saved.ids && saved.ids.length === XT_DATA.length) {
      startSession(saved.ids, '学习通 · 全部随机', { kind: 'random', idx: clamp(saved.idx || 0, 0, saved.ids.length - 1) });
    } else {
      startSession(shuffle(XT_DATA.map(function (q) { return q.id; })), '学习通 · 全部随机', { kind: 'random', idx: 0, fresh: true });
    }
  }
  function doXtReshuffle() {
    if (!window.confirm('会重新打乱学习通全部 ' + XT_DATA.length + ' 题的顺序并从第 1 题开始刷。已做记录和错题本不会清掉。')) return;
    startSession(shuffle(XT_DATA.map(function (q) { return q.id; })), '学习通 · 全部随机', { kind: 'random', idx: 0, fresh: true });
  }
  function doXtWrong() {
    var ids = xtWrongIds();
    if (!ids.length) { toast('学习通错题本是空的，去刷几题吧'); return; }
    startSession(ids, '学习通错题本', { kind: 'wrong', fresh: true });
  }
  function startXtChapterByName(name, forceIdx, fresh) {
    var ch = null;
    XT_CHAPTERS.forEach(function (c) { if (c.name === name) ch = c; });
    if (!ch) return;
    var ids = XT_DATA.filter(function (q) { return q.ci === ch.i; }).map(function (q) { return q.id; });
    var saved = xtSavedChapterIdx(name, ids.length);
    var idx = forceIdx != null ? forceIdx : (saved == null ? 0 : saved);
    startSession(ids, ch.title, { kind: 'chapter', chapter: name, idx: idx, fresh: !!fresh });
  }
  function restartXtChapter(name) {
    if (!window.confirm('会从第 1 题重新开始「' + name + '」。已做记录和错题本不会清掉，只重置本章的断点位置。')) return;
    startXtChapterByName(name, 0, true);
  }
  function startXtStudyChapterByName(name) {
    var ch = null;
    XT_CHAPTERS.forEach(function (c) { if (c.name === name) ch = c; });
    if (!ch) return;
    var ids = XT_DATA.filter(function (q) { return q.ci === ch.i; }).map(function (q) { return q.id; });
    startSession(ids, ch.title, { kind: 'chapter', chapter: name, idx: 0, study: true });
  }
  function startXtStudyAll() {
    startSession(XT_DATA.map(function (q) { return q.id; }), '学习通作业题', { kind: 'all', idx: 0, study: true });
  }
  function viewCustom() {
    var statsByName = {};
    chapterStats().forEach(function (s) { statsByName[s.name] = s; });
    var sel = state.custom.chapters;
    var totalQ = customChapterIds(sel).length;
    var rows = CHAPTERS.map(function (ch) {
      var st = statsByName[ch.name] || { total: 0, done: 0 };
      var on = sel.indexOf(ch.name) >= 0;
      return '<button type="button" class="custom-row' + (on ? ' on' : '') + '" data-act="custom-toggle" data-name="' + esc(ch.name) + '" aria-pressed="' + on + '">' +
        '<span class="custom-check">' + (on ? icon('check') : '') + '</span>' +
        '<span class="ch-num">' + pad2(ch.i) + '</span>' +
        '<span class="ch-main"><span class="ch-name">' + esc(ch.title) + '</span>' +
        '<span class="ch-sub">' + st.total + ' 题 · 已做 ' + st.done + '</span></span></button>';
    }).join('');
    var resume = '';
    var savedIds = state.custom.ids.filter(function (id) { return byId.has(id); });
    if (savedIds.length && sel.length && savedIds.length === totalQ) {
      resume = '<p class="custom-resume">上次混合刷到第 ' + ((state.custom.idx || 0) + 1) + ' / ' + savedIds.length + ' 题，点「混合刷题」接着刷；想换顺序点「重新打乱」。</p>';
    }
    return '<div class="section-title"><h2>自选章节刷题</h2><span>勾几个章节，混合在一起刷</span></div>' +
      '<div class="custom-bar"><b>已选 ' + sel.length + ' 章 · 共 ' + totalQ + ' 题</b>' +
      '<span><button type="button" class="btn small ghost" data-act="custom-all">全选</button>' +
      '<button type="button" class="btn small ghost" data-act="custom-clear">清空</button></span></div>' +
      '<div class="chapter-list">' + rows + '</div>' + resume +
      '<div class="custom-actions">' +
      '<button type="button" class="btn primary" data-act="custom-drill"' + (sel.length ? '' : ' disabled') + '>混合刷题（' + totalQ + ' 题）</button>' +
      '<button type="button" class="btn ghost" data-act="custom-study"' + (sel.length ? '' : ' disabled') + '>混合背题</button>' +
      '<button type="button" class="btn ghost" data-act="custom-reshuffle"' + (sel.length ? '' : ' disabled') + '>重新打乱</button>' +
      '</div>';
  }
  function setStudyMode(on) {
    var s = state.session;
    if (!s || !!s.study === !!on) return;
    s.study = !!on;
    if (!on) s.fresh = true;
    persistSession();
    render();
    toast(on ? '已切到背题：直接看答案，不记入做题记录' : '已切到刷题：点选项开始作答');
  }
  function startSingle(id) {
    var q = allById.get(id);
    if (!q) return;
    if (state.session && !window.confirm('切换到单题练习？当前组的位置将由新练习替换。')) return;
    startSession([id], qChapterTitle(q), { kind: 'single', fresh: true });
  }
  function masterQuestion(id) {
    var r = record(id);
    if (!r) return;
    r.inWrong = false;
    r.mastered = true;
    save(); render();
    toast('已移出错题本');
  }
  function toggleStar(id) {
    var list = isXtId(id) ? state.xt.stars : state.stars;
    var i = list.indexOf(id);
    if (i >= 0) { list.splice(i, 1); toast('已取消收藏'); }
    else { list.push(id); toast('已收藏'); }
    save(); render();
  }

  function multiDiffText(q, sel) {
    var wrong = String(sel || '').split('').filter(function (k) { return String(q.answer).indexOf(k) < 0; });
    var missed = String(q.answer).split('').filter(function (k) { return String(sel || '').indexOf(k) < 0; });
    var parts = [];
    if (wrong.length) parts.push('选错 ' + wrong.join(''));
    if (missed.length) parts.push('漏选 ' + missed.join(''));
    return parts.join('，');
  }
  function isMultiQ(q) { return !!q && (q.type === 'multi' || String(q.answer || '').length > 1); }
  function sortSel(sel) { return String(sel || '').split('').sort().join(''); }
  function cleanSel(sel, q) {
    var out = '';
    String(sel || '').replace(/[^A-G]/g, '').split('').forEach(function (k) {
      if (q && q.options[k] && out.indexOf(k) < 0) out += k;
    });
    return sortSel(out);
  }

  // ---------- 作答 ----------
  function tapOption(letter) {
    var s = state.session;
    if (!s) return;
    if (s.study) return;
    var q = allById.get(s.ids[s.idx]);
    if (!q || !q.options[letter]) return;
    cancelAutoNext();
    if (isMultiQ(q)) {
      if (!s.pending) s.pending = {};
      var cur = s.pending[q.id];
      if (cur === undefined) {
        var r0 = s.fresh ? ((s.attempts || {})[q.id] || null) : record(q.id);
        cur = r0 ? r0.sel : '';
      }
      cur = cur.indexOf(letter) >= 0 ? cur.replace(letter, '') : sortSel(cur + letter);
      s.pending[q.id] = cur;
      save();
      render();
      return;
    }
    gradeSelection(q, letter);
  }
  function submitMulti() {
    var s = state.session;
    if (!s || s.study) return;
    var q = allById.get(s.ids[s.idx]);
    if (!q || !isMultiQ(q)) return;
    var sel = cleanSel((s.pending || {})[q.id], q);
    if (!sel) { toast('先选至少一个选项'); return; }
    if (s.pending) delete s.pending[q.id];
    gradeSelection(q, sel);
  }
  function gradeSelection(q, letter) {
    var s = state.session;
    if (!s) return;
    cancelAutoNext();
    var prev = record(q.id);
    var att = (s.attempts || {})[q.id];
    if (s.fresh) { if (att && att.sel === letter) return; }
    else if (prev && prev.sel === letter && !prev.inWrong) return;
    var streak = prev ? (prev.streak || 0) : 0;
    var inWrong = prev ? !!prev.inWrong : false;
    var mastered = prev ? !!prev.mastered : false;
    var counted = s.counted[q.id] || { inc: false };
    var ok = sortSel(letter) === sortSel(q.answer);
    var toastMsg = '';
    if (ok) {
      if (inWrong) {
        if (!counted.inc) { streak += 1; counted.inc = true; }
        if (streak >= 2) { inWrong = false; mastered = true; }
        if (mastered && prev && prev.inWrong) toastMsg = '连对 2 次，已掌握，移出错题本';
        else if (inWrong) toastMsg = '答对 1 次，进待巩固，再连对 1 次就掌握';
      } else {
        streak = Math.max(streak, 1);
      }
    } else {
      streak = 0; inWrong = true; mastered = false;
    }
    s.counted[q.id] = counted;
    if (!s.attempts) s.attempts = {};
    s.attempts[q.id] = { sel: letter, correct: ok };
    var recObj = { sel: letter, correct: ok, streak: streak, inWrong: inWrong, mastered: mastered };
    if (isXtId(q.id)) state.xt.records[q.id] = recObj;
    else { state.records[q.id] = recObj; markDaily(q.id); }
    persistSession();
    render();
    if (toastMsg) toast(toastMsg);
    if (ok && state.settings.autoNext && s.idx < s.ids.length - 1) {
      autoNextTimer = setTimeout(function () {
        autoNextTimer = null;
        if (currentPath() === '/practice' && state.session === s && s.idx < s.ids.length - 1) goNext();
      }, 850);
    }
  }
  function goNext() {
    var s = state.session;
    if (!s) return;
    cancelAutoNext();
    if (s.idx < s.ids.length - 1) {
      s.idx++;
      persistSession();
      render();
      window.scrollTo(0, 0);
    } else {
      showSummary();
    }
  }
  function goPrev() {
    var s = state.session;
    if (!s) return;
    cancelAutoNext();
    if (s.idx > 0) {
      s.idx--;
      persistSession();
      render();
      window.scrollTo(0, 0);
    }
  }
  function showSummary() {
    var s = state.session;
    if (!s) return;
    cancelAutoNext();
    persistSession();
    if (!s.study && s.kind === 'unseen') {
      var allDone = s.ids.every(function (id) { return !!record(id); });
      if (allDone) delete state.unseen.all;
    }
    state.lastGroup = {
      ids: s.ids.slice(), title: s.title, kind: s.kind,
      filter: 'all', chapter: s.chapter || null, study: !!s.study,
      fresh: !!s.fresh, attempts: s.attempts || {}, bank: s.bank || ''
    };
    state.session = null;
    save();
    go('#/summary');
  }

  // ---------- 解析排版 ----------
  function parseExplanation(text) {
    var lines = String(text || '').split(/\n+/).map(function (t) { return t.trim(); }).filter(Boolean);
    var known = ['正确答案', '核心机制', '逐项分析', '记忆点', '版本提示', '考试记忆点', '步骤逻辑', '解析'];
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
    return parseExplanation(q.explanation).map(function (s) {
      if (s.title.indexOf('正确答案') === 0) {
        return '<div class="ans-chip">正确答案 · ' + esc(s.body) + '</div>';
      }
      var warn = s.title.indexOf('版本提示') === 0;
      return '<div class="ex-sec' + (warn ? ' warn' : '') + '"><div class="ex-h">' + esc(s.title) + '</div>' +
        '<div class="ex-b">' + esc(s.body) + '</div></div>';
    }).join('');
  }

  // ---------- 批注（手写 + 知识点笔记） ----------
  function ensureAnno(qid) {
    var a = state.anno[qid];
    if (!a) a = state.anno[qid] = { strokes: [], noteStrokes: [], note: '' };
    if (!Array.isArray(a.strokes)) a.strokes = [];
    if (!Array.isArray(a.noteStrokes)) a.noteStrokes = [];
    if (typeof a.note !== 'string') a.note = '';
    return a;
  }
  function currentAnnoQid() {
    var path = currentPath();
    if (path === '/practice' && state.session && state.session.ids[state.session.idx]) return state.session.ids[state.session.idx];
    if (path === '/exam' && state.examActive && state.examActive.ids[state.examActive.idx]) return state.examActive.ids[state.examActive.idx];
    return null;
  }
  function scheduleSave() {
    if (noteSaveTimer) clearTimeout(noteSaveTimer);
    noteSaveTimer = setTimeout(function () { noteSaveTimer = null; save(); }, 300);
  }
  function flushNoteSave() {
    if (noteSaveTimer) { clearTimeout(noteSaveTimer); noteSaveTimer = null; save(); }
  }
  function annoArray(qid, layer) {
    var a = state.anno[qid];
    if (!a) return [];
    return layer === 'note' && Array.isArray(a.noteStrokes) ? a.noteStrokes : (Array.isArray(a.strokes) ? a.strokes : []);
  }
  function setAnnoArray(qid, layer, arr) {
    var a = ensureAnno(qid);
    if (layer === 'note') a.noteStrokes = arr; else a.strokes = arr;
  }
  function pushUndo(qid, layer) {
    var snap = annoArray(qid, layer).slice();
    var stack = annoUndo[qid] || (annoUndo[qid] = []);
    stack.push({ layer: layer, arr: snap });
    if (stack.length > 20) stack.shift();
  }
  function noteHtml(q) {
    var a = state.anno[q.id];
    var note = (a && a.note) ? a.note : '';
    var hasHand = !!(a && a.noteStrokes && a.noteStrokes.length);
    var open = !!note || hasHand || annoOn;
    return '<details class="q-note"' + (open ? ' open' : '') + '>' +
      '<summary>' + icon('pen') + '我的笔记' + (note ? ' · ' + note.length + ' 字' : '') + (hasHand ? ' · 有手写' : '') + '</summary>' +
      '<div class="note-hand">' +
        '<div class="note-hand-label">知识点手写区 <span>点「批注」后用笔 / 手指写</span></div>' +
        '<div class="note-hand-wrap">' +
          '<canvas class="anno-canvas note-canvas" data-qid="' + q.id + '" data-layer="note" aria-hidden="true"></canvas>' +
          (hasHand ? '' : '<div class="note-hand-hint">在这里写知识点</div>') +
        '</div>' +
      '</div>' +
      '<textarea class="anno-note-input" data-qid="' + q.id + '" rows="3" placeholder="把这题的知识点、易错点记在这儿，自动保存…">' +
      esc(note) + '</textarea>' +
    '</details>';
  }
  function annoBarHtml() {
    if (!annoOn) return '';
    var cfg = state.settings.anno;
    var activeColor = cfg.tool === 'hi' ? cfg.hiColor : cfg.penColor;
    var tools = [['pen', 'pen', '钢笔'], ['hi', 'highlighter', '荧光笔'], ['eraser', 'eraser', '橡皮']];
    var colors = ANNO_COLORS.map(function (c) {
      return '<button type="button" class="anno-color' + (cfg.tool !== 'eraser' && c === activeColor ? ' on' : '') +
        '" data-act="anno-color" data-color="' + c + '" aria-label="颜色" title="颜色"><span style="background:' + c + '"></span></button>';
    }).join('');
    var sizes = ANNO_SIZES.map(function (w, i) {
      var barH = [2, 4, 6][i];
      return '<button type="button" class="anno-size' + (cfg.size === i ? ' on' : '') + '" data-act="anno-size" data-size="' + i +
        '" aria-label="粗细" title="粗细"><i style="height:' + barH + 'px"></i></button>';
    }).join('');
    return '<div class="anno-bar" role="toolbar" aria-label="批注工具栏">' +
      '<div class="anno-group">' + tools.map(function (t) {
        return '<button type="button" class="anno-tool' + (cfg.tool === t[0] ? ' on' : '') + '" data-act="anno-tool" data-tool="' + t[0] +
          '" aria-label="' + t[2] + '" title="' + t[2] + '">' + icon(t[1]) + '<span>' + t[2] + '</span></button>';
      }).join('') + '</div>' +
      '<span class="anno-sep"></span>' +
      '<div class="anno-group">' + colors + '</div>' +
      '<span class="anno-sep"></span>' +
      '<div class="anno-group">' + sizes + '</div>' +
      '<span class="anno-sep"></span>' +
      '<div class="anno-group">' +
        '<button type="button" data-act="anno-undo" aria-label="撤销上一笔" title="撤销上一笔">' + icon('undo') + '</button>' +
        '<button type="button" data-act="anno-clear" aria-label="清空批注" title="清空批注">' + icon('trash') + '</button>' +
        '<button type="button" class="anno-done" data-act="anno-toggle" aria-label="完成批注" title="完成批注">' + icon('check') + '</button>' +
      '</div>' +
    '</div>';
  }
  function drawStrokes(ctx, strokes, W, H) {
    if (!strokes || !strokes.length) return;
    strokes.forEach(function (s) {
      var p = s.p;
      if (!p || p.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.c;
      ctx.fillStyle = s.c;
      ctx.lineWidth = s.w;
      ctx.globalAlpha = s.t === 'hi' ? 0.32 : 1;
      if (p.length === 2) {
        ctx.beginPath();
        ctx.arc(p[0] * W, p[1] * H, Math.max(0.8, s.w / 2), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(p[0] * W, p[1] * H);
        for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * W, p[i + 1] * H);
        ctx.stroke();
      }
      ctx.restore();
    });
  }
  function segDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
    var t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  function strokeHit(s, pt, W, H) {
    var p = s.p;
    var px = pt.x * W, py = pt.y * H;
    var th = Math.max(8, s.w * 0.6 + 4);
    if (p.length === 2) return Math.hypot(px - p[0] * W, py - p[1] * H) <= th;
    for (var i = 2; i < p.length; i += 2) {
      if (segDist(px, py, p[i - 2] * W, p[i - 1] * H, p[i] * W, p[i + 1] * H) <= th) return true;
    }
    return false;
  }
  function initAnnotationLayers() {
    annoObservers.forEach(function (o) { try { o.disconnect(); } catch (e) {} });
    annoObservers = [];
    var list = document.querySelectorAll('canvas.anno-canvas');
    if (!list.length) return;
    Array.prototype.forEach.call(list, function (canvas) {
      var wrap = canvas.parentElement;
      var qid = canvas.getAttribute('data-qid');
      if (!wrap || !qid) return;
      var layer = canvas.getAttribute('data-layer') === 'note' ? 'note' : 'q';
      var readOnly = canvas.hasAttribute('data-readonly');
      var interactive = !readOnly && annoOn;
      var view = { w: 0, h: 0, dpr: 0, ctx: null };
      var drawing = null, erasing = false, erasedAny = false, erasingSnap = false, raf = 0;

      function redraw() {
        var ctx = view.ctx;
        if (!ctx) return;
        ctx.clearRect(0, 0, view.w, view.h);
        drawStrokes(ctx, annoArray(qid, layer), view.w, view.h);
        if (drawing) drawStrokes(ctx, [drawing], view.w, view.h);
      }
      function layout() {
        var w = Math.max(1, wrap.clientWidth);
        var h = Math.max(1, wrap.clientHeight);
        var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        if (view.w === w && view.h === h && view.dpr === dpr) return;
        view.w = w; view.h = h; view.dpr = dpr;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        view.ctx = canvas.getContext('2d');
        view.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        redraw();
      }
      function redrawSoon() {
        if (raf) return;
        raf = requestAnimationFrame(function () { raf = 0; redraw(); });
      }
      function getPoint(e) {
        var r = canvas.getBoundingClientRect();
        return {
          x: clamp((e.clientX - r.left) / (r.width || 1), 0, 1),
          y: clamp((e.clientY - r.top) / (r.height || 1), 0, 1)
        };
      }
      function eraseAt(pt) {
        var arr = annoArray(qid, layer);
        if (!arr.length) return false;
        for (var i = arr.length - 1; i >= 0; i--) {
          if (strokeHit(arr[i], pt, view.w, view.h)) {
            if (!erasingSnap) { pushUndo(qid, layer); erasingSnap = true; }
            arr.splice(i, 1);
            erasedAny = true;
            redraw();
            return true;
          }
        }
        return false;
      }
      function finish(e) {
        if (drawing) {
          var a = ensureAnno(qid);
          pushUndo(qid, layer);
          if (layer === 'note') a.noteStrokes.push(drawing); else a.strokes.push(drawing);
          drawing = null;
          if (layer === 'note') {
            var hint = wrap.querySelector('.note-hand-hint');
            if (hint) hint.style.display = 'none';
            var det = canvas.closest ? canvas.closest('details.q-note') : null;
            if (det) {
              var sm = det.querySelector('summary');
              if (sm && sm.textContent.indexOf('有手写') < 0) sm.textContent += ' · 有手写';
            }
          }
          save();
          redraw();
        }
        if (erasing) {
          erasing = false;
          if (erasedAny) save();
          erasedAny = false;
          erasingSnap = false;
        }
        if (e && e.pointerId != null) {
          try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) {}
        }
      }

      layout();
      if ('ResizeObserver' in window) {
        var ro = new ResizeObserver(function () { layout(); });
        ro.observe(wrap);
        annoObservers.push(ro);
      }
      canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      canvas.addEventListener('selectstart', function (e) { e.preventDefault(); });
      if (!interactive) return;

      canvas.classList.add('active');
      canvas.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        annoLastLayer[qid] = layer;
        var cfg = state.settings.anno;
        var pt = getPoint(e);
        if (cfg.tool === 'eraser') {
          erasing = true;
          erasedAny = false;
          erasingSnap = false;
          eraseAt(pt);
          return;
        }
        var base = ANNO_SIZES[clamp(cfg.size, 0, 2)];
        var hi = cfg.tool === 'hi';
        drawing = {
          t: hi ? 'hi' : 'pen',
          c: hi ? cfg.hiColor : cfg.penColor,
          w: +(hi ? base * 3.6 : base).toFixed(2),
          p: [Number(pt.x.toFixed(4)), Number(pt.y.toFixed(4))]
        };
        redraw();
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!drawing && !erasing) return;
        e.preventDefault();
        var pt = getPoint(e);
        if (drawing) {
          var p = drawing.p;
          var dx = pt.x - p[p.length - 2];
          var dy = pt.y - p[p.length - 1];
          if (dx * dx + dy * dy > 0.000006) {
            p.push(Number(pt.x.toFixed(4)), Number(pt.y.toFixed(4)));
            redrawSoon();
          }
        } else if (erasing) {
          eraseAt(pt);
        }
      });
      canvas.addEventListener('pointerup', finish);
      canvas.addEventListener('pointercancel', finish);
      canvas.addEventListener('lostpointercapture', finish);
    });
  }
  function toggleAnno() {
    if (currentPath() !== '/practice' && currentPath() !== '/exam') return;
    annoOn = !annoOn;
    render();
    toast(annoOn ? '批注模式：用笔在题目上写画，完成后点「完成」' : '已退出批注');
  }
  function setAnnoTool(tool) {
    if (['pen', 'hi', 'eraser'].indexOf(tool) < 0) return;
    state.settings.anno.tool = tool;
    save(); render();
  }
  function setAnnoColor(color) {
    if (ANNO_COLORS.indexOf(color) < 0) return;
    var cfg = state.settings.anno;
    if (cfg.tool === 'eraser') cfg.tool = 'pen';
    if (cfg.tool === 'hi') cfg.hiColor = color; else cfg.penColor = color;
    save(); render();
  }
  function setAnnoSize(size) {
    var cfg = state.settings.anno;
    cfg.size = clamp(size, 0, 2);
    if (cfg.tool === 'eraser') cfg.tool = 'pen';
    save(); render();
  }
  function undoAnno() {
    var qid = currentAnnoQid();
    if (!qid) return;
    var stack = annoUndo[qid];
    if (!stack || !stack.length) { toast('没有可撤销的批注'); return; }
    var last = stack.pop();
    var layer = (last && last.layer === 'note') ? 'note' : 'q';
    setAnnoArray(qid, layer, last && Array.isArray(last.arr) ? last.arr : []);
    save(); render();
    toast('已撤销上一笔');
  }
  function clearAnno() {
    var qid = currentAnnoQid();
    if (!qid) return;
    var a = ensureAnno(qid);
    if (!a.strokes.length && !a.noteStrokes.length) { toast('这道题还没有手写内容'); return; }
    if (!window.confirm('清空这道题的题目批注和手写笔记？（已输入的文字笔记不受影响）')) return;
    if (a.strokes.length) pushUndo(qid, 'q');
    if (a.noteStrokes.length) pushUndo(qid, 'note');
    a.strokes = [];
    a.noteStrokes = [];
    save(); render();
    toast('已清空手写内容');
  }

  // ---------- 知识点背诵 ----------
  function chapterByCi(ci) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].i === ci) return CHAPTERS[i];
    return null;
  }
  function viewKnowledge() {
    var ci = Number(hashParam('ch'));
    if (ci && chapterByCi(ci)) return viewKnowledgeChapter(ci);
    return viewKnowledgeHub();
  }
  function viewKnowledgeHub() {
    var readN = knowReadCount();
    var totalPts = knowTotalPoints();
    var next = null;
    CHAPTERS.forEach(function (c) { if (!next && !state.knowledge[c.i]) next = c; });
    var head = '<div class="page-head"><span class="eyebrow">知识点</span><h1>先把知识点背一遍，再去做题</h1>' +
      '<p>这里把 ' + DATA.length + ' 道题涉及的考点按 ' + CHAPTERS.length + ' 章分列出来，共 ' + totalPts + ' 个知识点，每一条都标了对应题号。先遮住内容自己背一遍，再点「背完这章，去刷题」做对应的章节题。</p></div>';
    var panel = '<div class="progress-card">' +
      '<div class="stats-row">' +
        '<div class="stat"><b>' + CHAPTERS.length + '</b><span>章节</span></div>' +
        '<div class="stat"><b>' + totalPts + '</b><span>知识点</span></div>' +
        '<div class="stat"><b>' + readN + '</b><span>已背章节</span></div>' +
        '<div class="stat"><b>' + (CHAPTERS.length - readN) + '</b><span>待背章节</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + (CHAPTERS.length ? Math.round(readN / CHAPTERS.length * 100) : 0) + '%"></i></div>' +
      '<div class="bar-label">' + (readN ? '已背 ' + readN + '/' + CHAPTERS.length + ' 章 · 背诵记录只存在当前浏览器' : '点一章开始，背完点「背完这章，去刷题」会记为已背') + '</div>' +
    '</div>';
    var actions = '<div class="know-actions">' +
      (next
        ? '<button type="button" class="btn primary" data-act="know-chapter" data-ci="' + next.i + '">' + icon('book') + '从「' + esc(next.title) + '」开始背</button>'
        : '<span class="hint">' + CHAPTERS.length + ' 章都标记背完了，可以再背一遍巩固。</span>') +
      '<a class="btn ghost" href="#/home">去刷题</a>' +
    '</div>';
    var rows = CHAPTERS.map(function (ch) {
      var kc = knowChapterData(ch.i);
      var pts = knowPointCount(ch.i);
      var qn = DATA.filter(function (q) { return q.ci === ch.i; }).length;
      var done = !!state.knowledge[ch.i];
      return '<div class="know-chapter-wrap">' +
        '<button type="button" class="chapter" data-act="know-chapter" data-ci="' + ch.i + '">' +
          '<span class="ch-num">' + pad2(ch.i) + '</span>' +
          '<span class="ch-main">' +
            '<span class="ch-name">' + esc(ch.title) + '<span class="know-read">' + (done ? '✓ 已背' : '') + '</span></span>' +
            '<span class="ch-sub">' + pts + ' 个知识点 · 对应本章 ' + qn + ' 题' + (kc ? '' : ' · 暂未整理') + '</span>' +
            '<span class="ch-bar"><i style="width:' + (done ? 100 : 0) + '%"></i></span>' +
          '</span>' +
          '<span class="ch-chev">' + icon('right') + '</span>' +
        '</button>' +
      '</div>';
    }).join('');
    return head + panel + actions +
      '<div class="section-title"><h2>' + CHAPTERS.length + ' 章 · 按章背</h2><span>先挑最没底的一章</span></div>' +
      '<div class="know-chapter-list">' + rows + '</div>' +
      '<p class="home-foot">知识点据《预防医学-习题(1).pdf》' + DATA.length + ' 道题整理 · 每条标了对应题号 · 以本班教材和老师课件为准</p>';
  }
  function viewKnowledgeChapter(ci) {
    var ch = chapterByCi(ci);
    var kc = knowChapterData(ci);
    if (!ch) return '<div class="empty"><b>没有这一章</b><p>回知识点列表重选一章吧。</p><a class="btn primary" href="#/knowledge">回知识点列表</a></div>';
    if (!kc) return '<div class="empty"><b>这章知识点还没整理好</b><p>' + esc(ch.title) + ' 暂时只有题目，可以先去刷题。</p><a class="btn primary" href="#/knowledge">回知识点列表</a></div>';
    if (knowCurrentCi !== ci) { knowCurrentCi = ci; knowOpen = {}; }
    var qn = DATA.filter(function (q) { return q.ci === ci; }).length;
    var pts = knowPointCount(ci);
    var idx = 0;
    CHAPTERS.forEach(function (c, i) { if (c.i === ci) idx = i; });
    var prev = CHAPTERS[idx - 1] || null, nextCh = CHAPTERS[idx + 1] || null;
    var no = 0;
    var sections = (kc.sections || []).map(function (sec, si) {
      var points = (sec.points || []).map(function (p, pi) {
        no++;
        var key = ci + '-' + si + '-' + pi;
        var masked = knowMasked && !knowOpen[key];
        return '<div class="know-point' + (masked ? ' masked' : '') + '"' +
            (knowMasked ? ' data-act="know-point" data-key="' + key + '" role="button" tabindex="0"' : '') + '>' +
          '<div class="know-point-head"><span class="know-point-num">' + pad2(no) + '</span>' +
            '<div class="know-point-t">' + esc(p.t) + '</div></div>' +
          '<div class="know-point-d">' + esc(p.d) + '</div>' +
          ((p.q && p.q.length) ? '<div class="know-point-q">对应题：' + esc(p.q.join(' · ')) + '</div>' : '') +
        '</div>';
      }).join('');
      return '<section class="know-section">' +
        '<div class="know-section-head"><h2>' + pad2(si + 1) + ' · ' + esc(sec.title) + '</h2><span>' + (sec.points || []).length + ' 个知识点</span></div>' +
        '<div class="know-points">' + points + '</div>' +
      '</section>';
    }).join('');
    var done = !!state.knowledge[ci];
    var head = '<div class="page-head"><span class="eyebrow">知识点 · ' + esc(ch.name) + (done ? ' · 已背' : '') + '</span>' +
      '<h1>' + esc(ch.title) + '</h1>' +
      '<p>' + esc(ch.name) + ' · 本章 ' + pts + ' 个知识点，对应 ' + qn + ' 道习题。先看一遍，或点「遮住内容，自己先背」；背完点「去刷题」做这一章的题。</p></div>';
    var actions = '<div class="know-actions">' +
      '<button type="button" class="btn ' + (knowMasked ? 'soft' : 'ghost') + '" data-act="know-mask">' + (knowMasked ? '显示全部内容' : '遮住内容，自己先背') + '</button>' +
      (knowMasked ? '<span class="know-mask-hint">点任意一条看答案</span>' : '') +
      '<a class="btn ghost" href="#/knowledge">换一章</a>' +
      '<button type="button" class="btn primary" data-act="know-to-quiz" data-ci="' + ci + '" data-name="' + esc(ch.name) + '">背完这章，去刷题（' + qn + ' 题）</button>' +
    '</div>';
    var note = kc.note ? '<div class="know-note"><b>口径提示</b><span>' + esc(kc.note) + '</span></div>' : '';
    var foot = '<div class="know-foot"><div><b>准备好了就去做题</b><span>会先标记这章知识点已背，然后进入本章练习（共 ' + qn + ' 题，接着上次的断点）。</span></div>' +
      '<button type="button" class="btn primary" data-act="know-to-quiz" data-ci="' + ci + '" data-name="' + esc(ch.name) + '">背完了，去刷本章题</button></div>';
    var nav = '<div class="know-nav">' +
      (prev ? '<a class="btn ghost small" href="#/knowledge?ch=' + prev.i + '">← ' + esc(prev.title) + '</a>' : '<span></span>') +
      (nextCh ? '<a class="btn ghost small" href="#/knowledge?ch=' + nextCh.i + '">' + esc(nextCh.title) + ' →</a>' : '<span></span>') +
    '</div>';
    return head + actions + note +
      '<div class="know-sections">' + sections + '</div>' + foot + nav +
      '<p class="home-foot">知识点据本章 ' + qn + ' 道题整理 · 对应题号可回查题目解析 · 以本班教材和老师课件为准</p>';
  }

  // ---------- 首页 ----------
  function examSubText() {
    var e = state.examActive;
    if (e) {
      var ans = e.ids.filter(function (id) { return !!e.answers[id]; }).length;
      var left = e.deadline ? fmtDur(e.deadline - Date.now()) : '不限时';
      return '进行中：' + (e.deadline ? '剩 ' + left : '不限时') + ' · 已答 ' + ans + '/' + e.ids.length + '，点这里继续';
    }
    var st = state.settings;
    return '随机 ' + st.examCount + ' 题 · ' + (st.examMinutes ? '限时 ' + st.examMinutes + ' 分钟' : '不限时') + ' · 满分 100';
  }

  function viewHome() {
    var total = DATA.length;
    var done = 0, good = 0;
    DATA.forEach(function (q) {
      var r = record(q.id);
      if (r) { done++; if (r.correct) good++; }
    });
    var wc = wrongCounts();
    var unseenN = unseenIds().length;
    var saved = savedRandom();
    var unseenSaved = state.unseen && state.unseen.all;
    var sess = state.session;
    var donePct = total ? Math.round(done / total * 100) : 0;
    var randomLabel = saved ? ('继续随机刷 · 已刷 ' + countRecorded(saved.ids) + '/' + saved.ids.length) : '全部随机刷';
    var wrongLabel = '只刷错题（' + wc.book + (wc.consolidating ? '，含待巩固 ' + wc.consolidating : '') + '）';
    var unseenLabel = unseenN ? ('还剩 ' + unseenN + ' 题') : '未做过的都刷完了';
    var unseenDisabled = unseenN === 0 && !(unseenSaved && unseenSaved.ids && unseenSaved.ids.length);
    var knowDone = knowReadCount();
    var knowTotalPts = knowTotalPoints();

    var hero = '<section class="hero">' +
      '<div class="hero-eyebrow">Preventive Medicine</div>' +
      '<h1>预防医学</h1>' +
      '<p class="hero-sub">共 ' + total + ' 题，按《预防医学》习题集章节整理。</p>' +
      '<div class="hero-chips">' +
        '<span class="hero-chip"><b>' + done + '</b>/' + total + ' 已做</span>' +
        '<span class="hero-chip">知识点 <b>' + knowDone + '</b>/' + CHAPTERS.length + ' 章已背</span>' +
        '<span class="hero-chip">正确率 <b>' + (done ? Math.round(good / done * 100) : '—') + '</b>' + (done ? '%' : '') + '</span>' +
        '<span class="hero-chip">今日 <b>' + todayCount() + '</b> 题</span>' +
      '</div>' +
      '<div class="hero-actions">' +
        '<a class="btn btn-white" href="#/knowledge">' + icon('book') + '背知识点</a>' +
        '<button type="button" class="btn btn-outline" data-act="random">' + esc(randomLabel) + '</button>' +
        '<button type="button" class="btn btn-outline" data-act="wrong-practice"' + (wc.book ? '' : ' disabled') + '>' + esc(wrongLabel) + '</button>' +
        (saved ? '<button type="button" class="btn btn-outline" data-act="reshuffle">重新随机（换个顺序从头刷）</button>' : '') +
      '</div>' +
    '</section>';

    var resume = '';
    if (sess && sess.ids && sess.ids.length) {
      resume = '<button type="button" class="todo-bar" data-act="resume">' +
        '<span class="tb-icon">' + icon('play') + '</span>' +
        '<span class="tb-main"><b>继续上次：' + esc(sess.title) + (sess.study ? ' · 背题' : '') + '</b>' +
          '<span>第 ' + (sess.idx + 1) + ' / ' + sess.ids.length + ' 题，点这里接着刷</span></span>' +
        '<span class="chev">' + icon('right') + '</span>' +
      '</button>';
    }

    var progress = '<div class="progress-card">' +
      '<div class="stats-row">' +
        '<div class="stat"><b>' + done + '</b><span>已做</span></div>' +
        '<div class="stat"><b>' + good + '</b><span>做对</span></div>' +
        '<div class="stat"><b>' + wc.book + '</b><span>错题本</span></div>' +
        '<div class="stat"><b>' + total + '</b><span>总题数</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + donePct + '%"></i></div>' +
      '<div class="bar-label">' + (done === 0 ? '还没开始，选一章或随机刷起来吧' : '已完成 ' + donePct + '% · 正确率 ' + Math.round(good / done * 100) + '%') + '</div>' +
      '<div class="bar-label">错题 ' + wc.wrong + ' · 待巩固 ' + wc.consolidating + '（连对 2 次移出错题本）· 已掌握 ' + wc.mastered + ' · 未做 ' + (total - done) + '</div>' +
    '</div>';

    var quick = '<div class="section-title"><h2>快捷入口</h2></div>' +
      '<div class="quick-grid">' +
        '<a class="quick-card" href="#/knowledge">' +
          '<span class="qc-icon">' + icon('book') + '</span><b>知识点背诵</b><small>' + CHAPTERS.length + ' 章 · ' + knowTotalPts + ' 个知识点，先背再做本章题</small></a>' +
        '<a class="quick-card" href="#/exam" id="exam-card">' +
          '<span class="qc-icon">' + icon('clipboard') + '</span><b>模拟考试</b><small id="exam-sub">' + esc(examSubText()) + '</small></a>' +
        '<a class="quick-card" href="#/report">' +
          '<span class="qc-icon">' + icon('chart') + '</span><b>学习报告</b><small>各章正确率 · 最薄弱的先补</small></a>' +
        '<button type="button" class="quick-card" data-act="unseen"' + (unseenDisabled ? ' disabled' : '') + '>' +
          '<span class="qc-icon">' + icon('target') + '</span><b>只刷未做过的</b><small>' + esc(unseenLabel) + '</small></button>' +
        '<a class="quick-card" href="#/custom">' +
          '<span class="qc-icon">' + icon('list') + '</span><b>自选章节</b><small>' + (state.custom.chapters.length ? ('已勾 ' + state.custom.chapters.length + ' 章 · 共 ' + customChapterIds(state.custom.chapters).length + ' 题') : '勾几个章节混合刷') + '</small></a>' +
        '<a class="quick-card" href="#/search">' +
          '<span class="qc-icon">' + icon('search') + '</span><b>搜索题目</b><small>按题干或选项关键词找题</small></a>' +
        '<a class="quick-card" href="#/xuetong">' +
          '<span class="qc-icon">' + icon('pen') + '</span><b>学习通作业题</b><small>' + XT_DATA.length + ' 题 · ' + XT_CHAPTERS.length + ' 章 · 已做 ' + XT_DATA.filter(function (q) { return !!record(q.id); }).length + '/' + XT_DATA.length + '，单独记录</small></a>' +
      '</div>';

    var recent = state.exams.length ? '<p class="recent-line">最近模拟：' + state.exams.slice(0, 3).map(function (e) {
      return '<b>' + (+e.score || 0) + ' 分</b>（' + fmtDate(e.at) + '，正确率 ' + (+e.accuracy || 0) + '%）';
    }).join(' · ') + '</p>' : '';

    var statsByName = {};
    chapterStats().forEach(function (s) { statsByName[s.name] = s; });
    var chapHtml = CHAPTERS.map(function (ch) {
      var st = statsByName[ch.name] || { total: 0, done: 0, good: 0 };
      var savedIdx = savedChapterIdx(ch.name, st.total);
      var p = st.total ? Math.round(st.done / st.total * 100) : 0;
      var meta = savedIdx != null
        ? '继续刷 · 已刷 ' + st.done + '/' + st.total + ' · 上次到第 ' + (savedIdx + 1) + ' 题'
        : (st.total + ' 题 · 已做 ' + st.done + ' · 做对 ' + st.good);
      return '<div class="chapter-wrap">' +
        '<button type="button" class="chapter" data-act="chapter" data-name="' + esc(ch.name) + '">' +
          '<span class="ch-num">' + pad2(ch.i) + '</span>' +
          '<span class="ch-main">' +
            '<span class="ch-name">' + esc(ch.title) + '</span>' +
            '<span class="ch-sub">' + esc(meta) + '</span>' +
            '<span class="ch-bar"><i style="width:' + p + '%"></i></span>' +
          '</span>' +
          '<span class="ch-chev">' + icon('right') + '</span>' +
        '</button>' +
        '<div class="chapter-actions">' +
          '<button type="button" class="chap-know" data-act="know-chapter" data-ci="' + ch.i + '">背知识点</button>' +
          '<button type="button" class="chap-study" data-act="study-chapter" data-name="' + esc(ch.name) + '" title="直接看答案和解析，背完可以一键开始刷这一组">背题这一章</button>' +
          (savedIdx != null
            ? '<button type="button" class="chap-restart" data-act="chapter-restart" data-name="' + esc(ch.name) + '">重新开始本章</button>'
            : '') +
        '</div>' +
      '</div>';
    }).join('');

    var chapters = '<div class="section-title" id="chapters"><h2>按章节刷</h2><span>' + CHAPTERS.length + ' 章 · ' + total + ' 题 · 每章可先背知识点</span></div>' +
      '<div class="chapter-list">' + chapHtml + '</div>';

    var backup = '<div class="panel home-backup">' +
      '<h2>数据备份</h2>' +
      '<p>进度存在这台设备的浏览器里。导出一份记录文件，换浏览器或清数据后导入就能恢复。</p>' +
      '<div class="backup-row">' +
        '<button type="button" class="btn ghost" data-act="export">导出记录</button>' +
        '<button type="button" class="btn ghost" data-act="import">导入记录</button>' +
      '</div>' +
    '</div>' +
    '<button type="button" class="reset-link" data-act="reset">重置全部进度</button>';

    var foot = '<p class="home-foot">题库据《预防医学-习题(1).pdf》整理校对 · 共 ' + total + ' 题 · 站点 v' + esc(META.version) + '</p>';

    return '<div class="pre-home"><div>' + hero + resume + quick + recent + '</div><aside>' + progress + backup + '</aside>' + chapters + foot + '</div>';
  }

  // ---------- 学习通作业题专区 ----------
  function viewXuetong() {
    var total = XT_DATA.length;
    var done = 0, good = 0;
    XT_DATA.forEach(function (q) {
      var r = record(q.id);
      if (r) { done++; if (r.correct) good++; }
    });
    var wc = xtWrongCounts();
    var donePct = total ? Math.round(done / total * 100) : 0;
    var saved = state.xt.random;
    var hasSavedRandom = !!(saved && saved.ids && saved.ids.length === total);
    var sess = state.session;
    var resume = '';
    if (sess && sess.bank === 'xt' && sess.ids && sess.ids.length) {
      resume = '<button type="button" class="todo-bar" data-act="resume">' +
        '<span class="tb-icon">' + icon('play') + '</span>' +
        '<span class="tb-main"><b>继续上次：' + esc(sess.title) + (sess.study ? ' · 背题' : '') + '</b>' +
          '<span>第 ' + (sess.idx + 1) + ' / ' + sess.ids.length + ' 题，点这里接着刷</span></span>' +
        '<span class="chev">' + icon('right') + '</span>' +
      '</button>';
    }
    var head = '<div class="page-head"><span class="eyebrow">学习通作业题</span>' +
      '<h1>学习通里面的作业题</h1>' +
      '<p>共 ' + total + ' 题、' + XT_CHAPTERS.length + ' 章，和预防 ' + DATA.length + ' 题分开记录：这里的进度、错题本不进预防的统计和模拟考试。后面章节布置了会续加进来。</p></div>';
    var progress = '<div class="progress-card">' +
      '<div class="stats-row">' +
        '<div class="stat"><b>' + done + '</b><span>已做</span></div>' +
        '<div class="stat"><b>' + good + '</b><span>做对</span></div>' +
        '<div class="stat"><b>' + wc.book + '</b><span>错题本</span></div>' +
        '<div class="stat"><b>' + total + '</b><span>总题数</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + donePct + '%"></i></div>' +
      '<div class="bar-label">' + (done === 0 ? '还没开始，选一章或全部随机刷起来吧' : '已完成 ' + donePct + '% · 正确率 ' + Math.round(good / done * 100) + '%') + '</div>' +
      '<div class="bar-label">错题 ' + wc.wrong + ' · 待巩固 ' + wc.consolidating + '（连对 2 次移出错题本）· 已掌握 ' + wc.mastered + ' · 未做 ' + (total - done) + '</div>' +
    '</div>';
    var actions = '<div class="know-actions">' +
      '<button type="button" class="btn primary" data-act="xt-random">' + icon('shuffle') +
        (hasSavedRandom ? '继续全部随机 · 已刷 ' + countRecorded(saved.ids) + '/' + total : '全部随机刷（' + total + ' 题）') + '</button>' +
      '<button type="button" class="btn ghost" data-act="xt-wrong"' + (wc.book ? '' : ' disabled') + '>只刷错题（' + wc.book + (wc.consolidating ? '，含待巩固 ' + wc.consolidating : '') + '）</button>' +
      '<button type="button" class="btn ghost" data-act="xt-study-all">背题全部</button>' +
      (hasSavedRandom ? '<button type="button" class="btn ghost" data-act="xt-reshuffle">重新打乱</button>' : '') +
    '</div>';
    var statsByName = {};
    xtChapterStats().forEach(function (st) { statsByName[st.name] = st; });
    var chapHtml = XT_CHAPTERS.map(function (ch) {
      var st = statsByName[ch.name] || { total: 0, done: 0, good: 0 };
      var savedIdx = xtSavedChapterIdx(ch.name, st.total);
      var p = st.total ? Math.round(st.done / st.total * 100) : 0;
      var meta = savedIdx != null
        ? '继续刷 · 已刷 ' + st.done + '/' + st.total + ' · 上次到第 ' + (savedIdx + 1) + ' 题'
        : (st.total + ' 题 · 已做 ' + st.done + ' · 做对 ' + st.good);
      return '<div class="chapter-wrap">' +
        '<button type="button" class="chapter" data-act="xt-chapter" data-name="' + esc(ch.name) + '">' +
          '<span class="ch-num">' + pad2(ch.i) + '</span>' +
          '<span class="ch-main">' +
            '<span class="ch-name">' + esc(ch.title) + '</span>' +
            '<span class="ch-sub">' + esc(meta) + '</span>' +
            '<span class="ch-bar"><i style="width:' + p + '%"></i></span>' +
          '</span>' +
          '<span class="ch-chev">' + icon('right') + '</span>' +
        '</button>' +
        '<div class="chapter-actions">' +
          '<button type="button" class="chap-study" data-act="xt-study-chapter" data-name="' + esc(ch.name) + '" title="直接看答案和解析，背完可以一键开始刷这一组">背题这一章</button>' +
          (savedIdx != null
            ? '<button type="button" class="chap-restart" data-act="xt-chapter-restart" data-name="' + esc(ch.name) + '">重新开始本章</button>'
            : '') +
        '</div>' +
      '</div>';
    }).join('');
    var chapters = '<div class="section-title"><h2>按章节刷</h2><span>' + XT_CHAPTERS.length + ' 章 · ' + total + ' 题</span></div>' +
      '<div class="chapter-list">' + chapHtml + '</div>';
    var foot = '<p class="home-foot">学习通作业题 · 记录只存在当前浏览器 · 导出记录时会一并带上</p>';
    return head + resume + progress + actions + chapters + foot;
  }

  // ---------- 练习页 ----------
  function viewPractice() {
    var s = state.session;
    if (!s || !s.ids.length) return '';
    var total = s.ids.length;
    var idx = clamp(s.idx, 0, total - 1);
    s.idx = idx;
    var q = allById.get(s.ids[idx]);
    if (!q) return '';
    var r = s.fresh ? ((s.attempts || {})[q.id] || null) : record(q.id);
    var graded = !!r;
    var study = !!s.study;
    var showAnswer = graded || study;
    var sel = r ? r.sel : '';
    var multi = isMultiQ(q);
    var pending = (!study && multi && s.pending && s.pending[q.id] !== undefined) ? s.pending[q.id] : null;
    var star = (s.bank === 'xt' ? state.xt.stars : state.stars).indexOf(q.id) >= 0;
    var letters = Object.keys(q.options).sort();
    var opts = letters.map(function (k) {
      var cls = 'opt';
      if (pending !== null) {
        if (pending.indexOf(k) >= 0) cls += ' selected';
      } else if (showAnswer) {
        if (String(q.answer).indexOf(k) >= 0) cls += ' correct';
        else if (!study && sel.indexOf(k) >= 0) cls += ' wrong';
        if (!study && sel.indexOf(k) >= 0) cls += ' picked';
      }
      return '<button type="button" class="' + cls + '" data-act="opt" data-k="' + k + '"' + (study ? ' disabled' : '') + '>' +
        '<span class="opt-key">' + k + '</span><span class="opt-text">' + esc(q.options[k]) + '</span></button>';
    }).join('');

    var banner = '';
    if (study) {
      banner = '<div class="result-banner ok"><span class="rb-icon">✓</span>' +
        '<div>正确答案：' + esc(q.answer) + '<span class="rb-sub">背题模式 · 直接看答案，不记入做题记录</span></div></div>';
    } else if (graded) {
      banner = '<div class="result-banner ' + (r.correct ? 'ok' : 'bad') + '">' +
        '<span class="rb-icon">' + (r.correct ? '✓' : '×') + '</span>' +
        '<div>' + (r.correct ? '回答正确' : '回答不正确') +
          '<span class="rb-sub">正确答案：' + esc(q.answer) + '　你的选择：' + esc(sel) + (r.correct ? '' : (multi ? ' · ' + multiDiffText(q, sel) + '，改选后点提交重新判分' : ' · 想改答案直接点其他选项')) + '</span></div></div>';
    }

    return '<div class="practice-top">' +
        (s.bank === 'xt'
          ? '<button type="button" class="p-back" data-act="to-xuetong">' + icon('left') + '学习通</button>'
          : '<button type="button" class="p-back" data-act="to-home">' + icon('left') + '首页</button>') +
        '<div class="p-title">' + esc(s.title) + '</div>' +
        '<button type="button" class="p-sheet" data-act="sheet">' + icon('list') + '题号 ' + (idx + 1) + '/' + total + '</button>' +
      '</div>' +
      '<div class="progress"><i style="width:' + Math.round((idx + 1) / total * 100) + '%"></i></div>' +
      '<div class="p-meta"><span>第 ' + (idx + 1) + ' / ' + total + ' 题</span><span>已做 ' + (s.fresh ? s.ids.filter(function (id) { return !!(s.attempts || {})[id]; }).length : countRecorded(s.ids)) + ' / ' + total + '</span></div>' +
      '<div class="mode-row">' +
        '<div class="seg mode-seg" role="group" aria-label="练习模式">' +
          '<button type="button" class="' + (study ? '' : 'on') + '" data-act="mode-quiz" aria-pressed="' + (!study) + '">刷题</button>' +
          '<button type="button" class="' + (study ? 'on' : '') + '" data-act="mode-study" aria-pressed="' + study + '">背题</button>' +
        '</div>' +
        '<span class="mode-hint">' + (study ? '直接显示答案，不记入做题记录' : (multi ? '多选选完点提交判分，需要时点讲解看解析' : '选完直接判分，需要时点讲解看解析')) + '</span>' +
      '</div>' +
      '<article class="qcard">' +
        '<div class="q-head">' +
          '<span class="q-tag">' + (multi ? '多选题' : (q.type === 'judge' ? '判断题' : '单选题')) + '</span>' +
          '<span class="q-chapter">' + esc(qChapterTitle(q)) + '</span>' +
          '<span class="q-tools">' +
            '<button type="button" class="q-tool' + (star ? ' on' : '') + '" data-act="star" data-id="' + q.id + '" aria-pressed="' + star + '">' +
              icon('star') + (star ? '已收藏' : '收藏') + '</button>' +
            '<button type="button" class="q-tool anno-toggle' + (annoOn ? ' on' : '') + '" data-act="anno-toggle" aria-pressed="' + annoOn + '">' +
              icon('pen') + (annoOn ? '批注中' : '批注') + '</button>' +
            '<button type="button" class="q-tool" data-act="explain">讲解</button>' +
          '</span>' +
        '</div>' +
        '<div class="q-anno-area">' +
          '<div class="q-stem">' + esc(q.stem) + '</div>' +
          '<p class="q-hint">' + (study ? '背题模式：直接显示答案和解析，不记入做题记录' : (multi ? '多选题：点选全部正确选项后点「提交答案」判分，全对才算对' : '点选项直接判分 · 想改答案直接点其他选项，会重新判分')) + '</p>' +
          '<div class="options">' + opts + '</div>' +
          (multi && !study
            ? '<button type="button" class="btn primary block" data-act="submit-multi"' + (pending ? '' : ' disabled') + '>提交答案' + (pending ? '（已选 ' + esc(pending) + '）' : '') + '</button>'
            : '') +
          '<canvas class="anno-canvas" data-qid="' + q.id + '" data-layer="q" aria-hidden="true"></canvas>' +
        '</div>' +
        banner +
        (showAnswer
          ? '<details class="explain"' + ((explainState && explainState.qid === q.id ? explainState.open : (study || state.settings.autoExplain)) ? ' open' : '') + '><summary data-act="toggle-explain" data-id="' + q.id + '"><span class="dot"></span>讲解</summary>' + explanationHtml(q) + '</details>'
          : '') +
        noteHtml(q) +
      '</article>' +
      '<div class="p-nav">' +
        '<button type="button" class="btn ghost" data-act="prev"' + (idx === 0 ? ' disabled' : '') + '>上一题</button>' +
        '<button type="button" class="btn primary" data-act="next">' + (idx === total - 1 ? (study ? '背完本组' : '查看小结') : '下一题') + '</button>' +
      '</div>' +
      annoBarHtml();
  }

  // ---------- 本组小结 ----------
  function viewSummary() {
    var g = state.lastGroup;
    if (!g || !g.ids.length) return '';
    var total = g.ids.length;
    var good = 0, bad = 0, none = 0, bookBad = 0;
    g.ids.forEach(function (id) {
      var rec = record(id);
      var r = g.fresh ? ((g.attempts || {})[id] || null) : rec;
      if (!r) none++;
      else if (r.correct) good++;
      else bad++;
      if (rec && rec.inWrong) bookBad++;
    });
    var pct = total ? Math.round(good / total * 100) : 0;
    if (g.study) {
      var doneCount = total - none;
      return '<div class="page-head"><h1>本组背完了</h1><p>' + esc(g.title) + ' · 共 ' + total + ' 题</p></div>' +
        '<div class="done-card">' +
          '<div class="done-ring" style="--p:100"><b>✓<small>背完</small></b></div>' +
          '<h2>趁热刷一遍，看看记住了多少</h2>' +
          '<p>背题不记入做题记录，放心点「开始刷这一组」。</p>' +
          '<div class="done-stats">' +
            '<div><b>' + total + '</b><span>本组题数</span></div>' +
            '<div><b>' + doneCount + '</b><span>做过</span></div>' +
            '<div><b>' + bookBad + '</b><span>错题本</span></div>' +
          '</div>' +
          '<div class="done-actions">' +
            '<button type="button" class="btn primary" data-act="study-to-quiz">开始刷这一组</button>' +
            '<button type="button" class="btn ghost" data-act="summary-again">再背一遍</button>' +
            (g.bank === 'xt'
              ? '<button type="button" class="btn ghost" data-act="to-xuetong">返回学习通</button>'
              : '<button type="button" class="btn ghost" data-act="to-home">返回首页</button>') +
          '</div>' +
        '</div>';
    }
    return '<div class="page-head"><h1>本组小结</h1><p>' + esc(g.title) + ' · 共 ' + total + ' 题</p></div>' +
      '<div class="done-card">' +
        '<div class="done-ring" style="--p:' + pct + '"><b>' + pct + '<small>正确率</small></b></div>' +
        '<h2>' + (bad === 0 && none === 0 ? '全对，漂亮！' : '这一组刷完了') + '</h2>' +
        '<p>' + esc(g.title) + ' · 正确率（答对 ' + good + ' / ' + total + '）</p>' +
        '<div class="done-stats">' +
          '<div><b>' + good + '</b><span>答对</span></div>' +
          '<div><b>' + bad + '</b><span>答错</span></div>' +
          '<div><b>' + none + '</b><span>未答</span></div>' +
        '</div>' +
        '<div class="done-actions">' +
          '<button type="button" class="btn primary" data-act="summary-wrong"' + (bookBad ? '' : ' disabled') + '>只重刷本组错题（' + bookBad + '）</button>' +
          '<button type="button" class="btn ghost" data-act="summary-again">再刷一遍本组</button>' +
          (g.bank === 'xt'
            ? '<button type="button" class="btn ghost" data-act="to-xuetong">返回学习通</button>'
            : '<button type="button" class="btn ghost" data-act="to-home">返回首页</button>') +
        '</div>' +
      '</div>';
  }

  // ---------- 错题本 / 收藏 ----------
  function viewWrong(kind) {
    var isWrong = kind !== 'star';
    var list = DATA.filter(function (q) {
      if (isWrong) { var r = record(q.id); return !!(r && r.inWrong); }
      return state.stars.indexOf(q.id) >= 0;
    });
    var wc = wrongCounts();
    var head = '<div class="page-head"><h1>' + (isWrong ? '错题本' : '收藏题目') + '</h1>' +
      '<p>' + (isWrong ? '答错的题自动进来；连续答对 2 次后移出错题本。' : '做题时点「收藏」的题会留在这里。') + '</p></div>';
    var tabs = '<div class="tabs">' +
      '<a class="tab' + (isWrong ? ' on' : '') + '" href="#/wrong">错题本 <span>' + wc.book + '</span></a>' +
      '<a class="tab' + (!isWrong ? ' on' : '') + '" href="#/starred">收藏 <span>' + state.stars.length + '</span></a>' +
    '</div>';
    if (!list.length) {
      return head + tabs +
        '<div class="empty"><div class="empty-icon">' + icon(isWrong ? 'bookmark' : 'star') + '</div>' +
        '<b>' + (isWrong ? '错题本是空的' : '还没有收藏的题') + '</b>' +
        '<p>' + (isWrong ? '答错的题会自动出现在这里；连续答对 2 次自动移出。' : '做题时点右上角的「收藏」，方便以后再回来看。') + '</p></div>';
    }
    var summary = isWrong
      ? '<div class="panel wrong-summary">' +
          '<div><b>错题 ' + wc.wrong + ' · 待巩固 ' + wc.consolidating + ' · 已掌握 ' + wc.mastered + '</b>' +
          '<span>待巩固的题再连对 2 次就掌握，自动移出错题本</span></div>' +
          '<button type="button" class="btn primary" data-act="wrong-practice">开始重练</button>' +
        '</div>'
      : '';
    var items = list.map(function (q) {
      var r = record(q.id) || { streak: 0 };
      var meta = isWrong
        ? '<span class="tag">' + ((r.streak || 0) >= 1 ? '待巩固' : '错题') + '</span><span>连对 ' + (r.streak || 0) + '/2</span>'
        : '<span>已收藏</span>';
      return '<div class="wrong-item">' +
        '<div class="wrong-meta">' + esc(chOf(q.ci).title) + ' · ' + meta + '</div>' +
        '<div class="wrong-stem">' + esc(q.stem) + '</div>' +
        '<div class="wrong-actions">' +
          '<button type="button" class="btn small ghost" data-act="single" data-id="' + q.id + '">做这道</button>' +
          (isWrong
            ? '<button type="button" class="btn small ghost" data-act="master" data-id="' + q.id + '">移出错题本</button>'
            : '<button type="button" class="btn small ghost" data-act="star" data-id="' + q.id + '">取消收藏</button>') +
        '</div></div>';
    }).join('');
    return head + tabs + summary + '<div class="wrong-list">' + items + '</div>';
  }

  // ---------- 学习报告 ----------
  function viewReport() {
    var stats = chapterStats();
    var done = 0, good = 0;
    stats.forEach(function (s) { done += s.done; good += s.good; });
    var wc = wrongCounts();
    var acc = done ? Math.round(good / done * 100) : null;
    var attempted = stats.filter(function (s) { return s.done > 0; })
      .sort(function (a, b) { return a.acc - b.acc || b.done - a.done; });
    var weak = attempted.slice(0, 3);
    var rest = stats.filter(function (s) { return s.done === 0; });

    var weakHtml = weak.length
      ? weak.map(function (s) {
          return '<div class="weak-row">' +
            '<div class="weak-main"><b>' + esc(s.name) + '</b>' +
            '<div class="report-meta">正确率 ' + s.acc + '% · 做对 ' + s.good + '/' + s.done + '（本章共 ' + s.total + ' 题）</div></div>' +
            '<button type="button" class="btn small ghost" data-act="chapter" data-name="' + esc(s.name) + '">去刷</button>' +
          '</div>';
        }).join('')
      : '<p class="empty-note">还没有作答记录，刷完一组这里会指出最薄弱的章节。</p>';

    var rows = attempted.concat(rest).map(function (s) {
      if (!s.done) {
        return '<div class="report-row">' +
          '<div class="report-head"><span class="name">' + esc(s.name) + '</span><span class="pct">未做</span></div>' +
          '<div class="report-meta">共 ' + s.total + ' 题，还没开始</div>' +
          '<div class="report-bar"><i style="width:0%"></i></div></div>';
      }
      var cls = s.acc < 60 ? 'low' : (s.acc < 80 ? 'mid' : '');
      return '<div class="report-row">' +
        '<div class="report-head"><span class="name">' + esc(s.name) + '</span><span class="pct">' + s.acc + '%</span></div>' +
        '<div class="report-meta">做对 ' + s.good + ' / 已做 ' + s.done + ' · 本章共 ' + s.total + ' 题</div>' +
        '<div class="report-bar"><i class="' + cls + '" style="width:' + s.acc + '%"></i></div></div>';
    }).join('');

    var days = last7();
    var maxCount = Math.max.apply(null, days.map(function (d) { return d.count; }).concat([1]));
    var dayHtml = days.map(function (d) {
      var h = Math.max(3, Math.round(d.count / maxCount * 84));
      return '<div class="day-bar' + (d.today ? ' today' : '') + '">' +
        '<b>' + (d.count || '') + '</b><i style="height:' + h + 'px"></i><span>' + d.label + '</span></div>';
    }).join('');

    var exams = state.exams.slice(0, 5).map(function (e) {
      return '<div class="exam-record"><b>' + (+e.score || 0) + '<small> 分</small></b>' +
        '<span class="er-pct">' + (+e.accuracy || 0) + '%</span>' +
        '<span class="er-date">' + fmtDate(e.at) + ' · 答对 ' + (+e.good || 0) + '/' + (+e.total || 0) + '</span></div>';
    }).join('');

    return '<div class="page-head"><h1>学习报告</h1>' +
        '<p>' + (done ? '按正确率从低到高排，最薄弱的在最上面' : '还没做题，先刷一组再来看报告') + '</p></div>' +
      '<div class="stat-cards">' +
        '<div class="stat-card"><b>' + (acc == null ? '—' : acc + '%') + '</b><span>总正确率</span></div>' +
        '<div class="stat-card"><b>' + done + '<small> / ' + DATA.length + '</small></b><span>已做</span></div>' +
        '<div class="stat-card"><b>' + wc.mastered + '</b><span>已掌握</span></div>' +
        '<div class="stat-card"><b>' + wc.book + '</b><span>错题本</span></div>' +
      '</div>' +
      '<p class="report-sub">错题 ' + wc.wrong + ' · 待巩固 ' + wc.consolidating + ' · 未做 ' + (DATA.length - done) + '。正确率按每题最近一次作答算。</p>' +
      '<div class="section-title"><h2>最薄弱的 3 章（先补这些）</h2></div>' +
      '<div class="panel report-panel">' + weakHtml + '</div>' +
      '<div class="section-title"><h2>各章正确率（从低到高）</h2></div>' +
      '<div class="panel report-panel">' + rows + '</div>' +
      '<div class="section-title"><h2>最近 7 天</h2><span>今日 ' + todayCount() + ' 题 · 连续 ' + streakDays() + ' 天</span></div>' +
      '<div class="panel"><div class="day-bars">' + dayHtml + '</div></div>' +
      (exams ? '<div class="section-title"><h2>最近模拟考试</h2></div><div class="panel">' + exams + '</div>' : '');
  }

  // ---------- 模拟考试 ----------
  function examAnsweredCount(e) {
    return e.ids.filter(function (id) { return !!e.answers[id]; }).length;
  }
  function viewExamSetup() {
    var st = state.settings;
    var counts = [20, 50, 100, DATA.length].filter(function (n, i, arr) {
      return n > 0 && n <= DATA.length && arr.indexOf(n) === i;
    }).sort(function (a, b) { return a - b; });
    var mins = [20, 40, 60, 0];
    var recent = state.exams.slice(0, 5).map(function (e) {
      return '<div class="exam-record"><b>' + (+e.score || 0) + '<small> 分</small></b>' +
        '<span class="er-pct">' + (+e.accuracy || 0) + '%</span>' +
        '<span class="er-date">' + fmtDate(e.at) + ' · 答对 ' + (+e.good || 0) + '/' + (+e.total || 0) + '</span></div>';
    }).join('');
    return '<div class="exam-setup">' +
      '<div class="page-head"><h1>模拟考试</h1><p>随机抽题、闭卷、计时；交卷后再看答案和解析。</p></div>' +
      '<div class="panel">' +
        '<div class="exam-opt-row"><span>题数</span><div class="chips">' +
          counts.map(function (n) {
            return '<button type="button" class="chip' + (st.examCount === n ? ' on' : '') + '" data-act="exam-count" data-v="' + n + '">' +
              (n === DATA.length ? '全部 ' + n : n + ' 题') + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="exam-opt-row"><span>时长</span><div class="chips">' +
          mins.map(function (m) {
            return '<button type="button" class="chip' + (st.examMinutes === m ? ' on' : '') + '" data-act="exam-minutes" data-v="' + m + '">' +
              (m ? m + ' 分钟' : '不限时') + '</button>';
          }).join('') +
        '</div></div>' +
        '<button type="button" class="btn primary block" data-act="exam-start">开始考试</button>' +
        '<p style="color:var(--muted);font-size:12.5px;margin-top:12px">考试中不显示答案，交卷后统一判分；可以标记不确定的题，刷新页面或暂时离开都不会丢进度。</p>' +
      '</div>' +
      (recent ? '<div class="panel"><h2>最近成绩</h2>' + recent + '</div>' : '') +
    '</div>';
  }
  function startExam() {
    var st = state.settings;
    var count = clamp(st.examCount, 1, DATA.length);
    var minutes = st.examMinutes;
    var ids = shuffle(poolIds()).slice(0, count);
    state.examActive = {
      ids: ids, answers: {}, marked: {}, idx: 0,
      startedAt: Date.now(), deadline: minutes ? Date.now() + minutes * 60000 : 0,
      minutes: minutes
    };
    save();
    if (currentPath() === '/exam') render();
    else go('#/exam');
    toast('模拟考试开始：' + count + ' 题，' + (minutes ? minutes + ' 分钟' : '不限时'));
  }
  function viewExamRun() {
    var e = state.examActive;
    if (!e) return '';
    var total = e.ids.length;
    var idx = clamp(e.idx, 0, total - 1);
    e.idx = idx;
    var q = byId.get(e.ids[idx]);
    if (!q) return '';
    var picked = e.answers[q.id] || '';
    var marked = !!e.marked[q.id];
    var letters = Object.keys(q.options).sort();
    var opts = letters.map(function (k) {
      return '<button type="button" class="opt' + (picked === k ? ' selected' : '') + '" data-act="exam-pick" data-k="' + k + '">' +
        '<span class="opt-key">' + k + '</span><span class="opt-text">' + esc(q.options[k]) + '</span></button>';
    }).join('');
    var timerText = e.deadline ? fmtDur(Math.max(0, e.deadline - Date.now())) : '不限时';
    var low = e.deadline && (e.deadline - Date.now()) < 5 * 60000;
    var markedN = Object.keys(e.marked).length;
    return '<div class="practice-top">' +
        '<button type="button" class="p-back" data-act="to-home">' + icon('left') + '首页</button>' +
        '<div class="p-title">模拟考试</div>' +
        '<button type="button" class="p-sheet" data-act="sheet">' + icon('list') + '题号 ' + (idx + 1) + '/' + total + '</button>' +
      '</div>' +
      '<div class="exam-top">' +
        '<span class="exam-timer' + (low ? ' low' : '') + '" id="exam-timer">' + icon('clock') + '<b>' + timerText + '</b></span>' +
        '<span class="exam-live" id="exam-live">已答 ' + examAnsweredCount(e) + '/' + total + (markedN ? ' · 标记 ' + markedN : '') + '</span>' +
        '<button type="button" class="exam-submit-top" data-act="exam-submit">交卷</button>' +
      '</div>' +
      '<div class="progress"><i style="width:' + Math.round((idx + 1) / total * 100) + '%"></i></div>' +
      '<article class="qcard">' +
        '<div class="q-head"><span class="q-tag">单选题</span><span class="q-chapter">' + esc(chOf(q.ci).title) + '</span>' +
          '<span class="q-tools">' +
            '<button type="button" class="q-tool anno-toggle' + (annoOn ? ' on' : '') + '" data-act="anno-toggle" aria-pressed="' + annoOn + '">' +
              icon('pen') + (annoOn ? '批注中' : '批注') + '</button>' +
            '<button type="button" class="q-tool" data-act="explain">讲解</button>' +
          '</span></div>' +
        '<div class="q-anno-area">' +
          '<div class="q-stem">' + esc(q.stem) + '</div>' +
          '<p class="q-hint">点选答案，可改选，交卷后统一评分</p>' +
          '<div class="options">' + opts + '</div>' +
          '<canvas class="anno-canvas" data-qid="' + q.id + '" data-layer="q" aria-hidden="true"></canvas>' +
        '</div>' +
        noteHtml(q) +
      '</article>' +
      '<div class="p-nav three">' +
        '<button type="button" class="btn ghost" data-act="exam-prev"' + (idx === 0 ? ' disabled' : '') + '>上一题</button>' +
        '<button type="button" class="btn ghost" data-act="exam-next"' + (idx === total - 1 ? ' disabled' : '') + '>' + (idx === total - 1 ? '已是最后一题' : '下一题') + '</button>' +
        '<button type="button" class="btn ' + (marked ? 'soft' : 'primary') + '" data-act="exam-mark">' + (marked ? '取消标记' : '标记不确定') + '</button>' +
      '</div>' +
      annoBarHtml();
  }
  function examPick(letter) {
    var e = state.examActive;
    if (!e || !letter) return;
    var q = byId.get(e.ids[e.idx]);
    if (!q || !q.options[letter]) return;
    e.answers[q.id] = letter;
    save(); render();
  }
  function examMark() {
    var e = state.examActive;
    if (!e) return;
    var q = byId.get(e.ids[e.idx]);
    if (!q) return;
    if (e.marked[q.id]) delete e.marked[q.id];
    else e.marked[q.id] = true;
    save(); render();
  }
  function examPrev() {
    var e = state.examActive;
    if (!e) return;
    if (e.idx > 0) { e.idx--; save(); render(); window.scrollTo(0, 0); }
  }
  function examNext() {
    var e = state.examActive;
    if (!e) return;
    if (e.idx < e.ids.length - 1) { e.idx++; save(); render(); window.scrollTo(0, 0); }
  }
  function openExamSubmit() {
    var e = state.examActive;
    if (!e) return;
    var ans = examAnsweredCount(e);
    var none = e.ids.length - ans;
    var marked = Object.keys(e.marked).length;
    document.getElementById('modal-root').innerHTML =
      '<div class="modal-backdrop" data-backdrop="1">' +
        '<div class="sheet" role="dialog" aria-modal="true" aria-label="交卷确认">' +
          '<div class="sheet-head"><h2>交卷？</h2><button type="button" class="close" data-act="close-modal" aria-label="关闭">×</button></div>' +
          '<p class="modal-text">已答 ' + ans + ' 题，未答 ' + none + ' 题' + (marked ? '，标记不确定 ' + marked + ' 题' : '') + '。交卷后统一评分，未答的按错算。</p>' +
          '<div class="modal-actions">' +
            '<button type="button" class="btn ghost" data-act="close-modal">继续答题</button>' +
            '<button type="button" class="btn primary" data-act="exam-submit-ok">确认交卷</button>' +
          '</div>' +
          '<button type="button" class="abandon" data-act="exam-abandon">放弃本次考试（不计成绩）</button>' +
        '</div>' +
      '</div>';
  }
  function abandonExam() {
    state.examActive = null;
    save();
    closeModal();
    go('#/home');
    toast('已放弃本次考试');
  }
  function finalizeExam(auto) {
    var e = state.examActive;
    if (!e) return;
    var good = 0, none = 0, byChapter = {};
    e.ids.forEach(function (id) {
      var q = byId.get(id);
      if (!q) return;
      var sel = e.answers[id] || '';
      if (!byChapter[q.chapter]) byChapter[q.chapter] = { name: q.chapter, total: 0, good: 0 };
      byChapter[q.chapter].total++;
      if (!sel) none++;
      else if (sel === q.answer) { good++; byChapter[q.chapter].good++; }
    });
    var total = e.ids.length;
    var accuracy = total ? Math.round(good / total * 100) : 0;
    var usedMin = Math.max(1, Math.round((Date.now() - e.startedAt) / 60000));
    var weak = Object.keys(byChapter).map(function (k) {
      var c = byChapter[k];
      c.acc = c.total ? Math.round(c.good / c.total * 100) : 0;
      return c;
    }).filter(function (c) { return c.good < c.total; })
      .sort(function (a, b) { return a.acc - b.acc || b.total - a.total; }).slice(0, 3);
    var answers = {}, marked = {};
    e.ids.forEach(function (id) {
      if (e.answers[id]) answers[id] = e.answers[id];
      if (e.marked[id]) marked[id] = true;
    });
    state.lastExam = {
      ids: e.ids.slice(), answers: answers, marked: marked,
      score: accuracy, good: good, bad: total - good - none, none: none,
      markedCount: Object.keys(marked).length, accuracy: accuracy, usedMin: usedMin,
      auto: !!auto, at: Date.now(), weak: weak
    };
    state.exams.unshift({ at: state.lastExam.at, score: accuracy, good: good, total: total, accuracy: accuracy });
    if (state.exams.length > 10) state.exams.length = 10;
    state.examActive = null;
    save();
    reviewWrongOnly = false;
    go('#/exam/result');
    if (auto) toast('时间到，已自动交卷');
  }
  function viewExamResult() {
    var e = state.lastExam;
    if (!e) return '';
    var total = e.ids.length;
    var weakHtml = (e.weak && e.weak.length)
      ? e.weak.map(function (c) {
          return '<div class="weak-row">' +
            '<div class="weak-main"><b>' + esc(c.name) + '</b>' +
            '<div class="report-meta">本次做对 ' + c.good + '/' + c.total + ' · 正确率 ' + c.acc + '%</div></div>' +
            '<button type="button" class="btn small ghost" data-act="chapter" data-name="' + esc(c.name) + '">去刷</button>' +
          '</div>';
        }).join('')
      : '<p class="empty-note">全对，没有薄弱章节。</p>';

    var reviewIds = e.ids.filter(function (id) {
      if (!reviewWrongOnly) return true;
      var sel = e.answers[id] || '';
      return !(sel && sel === byId.get(id).answer);
    });
    var items = reviewIds.map(function (id) {
      var q = byId.get(id);
      var sel = e.answers[id] || '';
      var ok = !!sel && sel === q.answer;
      var a = state.anno[q.id];
      var hasStrokes = !!(a && a.strokes && a.strokes.length);
      var hasHandNote = !!(a && a.noteStrokes && a.noteStrokes.length);
      var letters = Object.keys(q.options).sort();
      var opts = letters.map(function (k) {
        var cls = 'opt';
        if (k === q.answer) cls += ' correct';
        else if (sel === k) cls += ' wrong';
        if (sel === k) cls += ' picked';
        return '<button type="button" class="' + cls + '" disabled><span class="opt-key">' + k + '</span><span class="opt-text">' + esc(q.options[k]) + '</span></button>';
      }).join('');
      return '<div class="review-item">' +
        '<div class="ri-head"><span class="bad">第 ' + (e.ids.indexOf(id) + 1) + ' 题</span>' +
          '<span>' + esc(chOf(q.ci).title) + '</span>' +
          (e.marked[id] ? '<span class="q-tag warn-tag">标记不确定</span>' : '') + '</div>' +
        '<div class="q-anno-area">' +
          '<div class="ri-stem">' + esc(q.stem) + '</div>' +
          '<div class="options review-options">' + opts + '</div>' +
          (hasStrokes ? '<canvas class="anno-canvas" data-qid="' + q.id + '" data-layer="q" data-readonly="1" aria-hidden="true"></canvas>' : '') +
        '</div>' +
        '<div class="result-banner ' + (ok ? 'ok' : 'bad') + '"><span class="rb-icon">' + (ok ? '✓' : '×') + '</span>' +
          '<div>' + (ok ? '答对' : (sel ? '答错' : '未答')) +
          '<span class="rb-sub">我的答案：' + esc(sel || '（未答）') + '　正确答案：' + esc(q.answer) + '</span></div></div>' +
        '<div class="explain review-explain">' + explanationHtml(q) + '</div>' +
        (hasHandNote
          ? '<div class="review-note-hand"><b>手写笔记</b><div class="note-hand-wrap">' +
            '<canvas class="anno-canvas note-canvas" data-qid="' + q.id + '" data-layer="note" data-readonly="1" aria-hidden="true"></canvas>' +
            '</div></div>'
          : '') +
        (a && a.note ? '<div class="review-note"><b>我的笔记</b><span>' + esc(a.note) + '</span></div>' : '') +
      '</div>';
    }).join('');

    return '<div class="exam-result">' +
      '<div class="result-hero">' +
        '<div class="result-score">' + e.score + '<small> 分</small></div>' +
        '<p>' + (e.auto ? '超时自动交卷 · ' : '') + '用时约 ' + e.usedMin + ' 分钟 · ' + (total === 50 ? '每题 2 分' : '按百分比折算') + '</p>' +
        '<p style="margin-top:4px">满分 100 · 正确率 ' + e.accuracy + '%（答对 ' + e.good + ' / ' + total + '）</p>' +
        '<div class="stat-strip">' +
          '<div class="stat-box"><b>' + e.good + '</b><span>答对</span></div>' +
          '<div class="stat-box"><b>' + e.bad + '</b><span>答错</span></div>' +
          '<div class="stat-box"><b>' + e.none + '</b><span>未答</span></div>' +
          '<div class="stat-box"><b>' + (e.markedCount || 0) + '</b><span>标记不确定</span></div>' +
        '</div>' +
        '<p>' + (e.markedCount ? '标记不确定 ' + e.markedCount + ' 题，回看时重点看这些。' : '没有标记不确定的题。') + '</p>' +
        '<div class="result-actions">' +
          '<button type="button" class="btn primary" data-act="exam-again">再考一套</button>' +
          '<button type="button" class="btn ghost" data-act="to-home">返回首页</button>' +
        '</div>' +
      '</div>' +
      '<div class="section-title"><h2>本次薄弱章节</h2></div>' +
      '<div class="panel report-panel">' + weakHtml + '</div>' +
      '<div class="section-title"><h2>逐题回看</h2></div>' +
      '<div class="chips" style="margin-bottom:12px">' +
        '<button type="button" class="chip' + (!reviewWrongOnly ? ' on' : '') + '" data-act="review-all">全部 ' + total + ' 题</button>' +
        '<button type="button" class="chip' + (reviewWrongOnly ? ' on' : '') + '" data-act="review-wrong">只看错题（' + (e.bad + e.none) + '）</button>' +
      '</div>' +
      '<div class="exam-review">' + (items || '<div class="empty"><b>没有错题，全对。</b></div>') + '</div>' +
    '</div>';
  }
  function tickExam() {
    var e = state.examActive;
    if (!e) return;
    if (e.deadline && Date.now() >= e.deadline) { finalizeExam(true); return; }
    var path = currentPath();
    if (path === '/exam') {
      var el = document.getElementById('exam-timer');
      if (el) {
        var b = el.querySelector('b');
        if (b) b.textContent = e.deadline ? fmtDur(e.deadline - Date.now()) : '不限时';
        el.classList.toggle('low', !!e.deadline && (e.deadline - Date.now()) < 5 * 60000);
      }
      var live = document.getElementById('exam-live');
      if (live) {
        var m = Object.keys(e.marked).length;
        live.textContent = '已答 ' + examAnsweredCount(e) + '/' + e.ids.length + (m ? ' · 标记 ' + m : '');
      }
    } else if (path === '/home') {
      var sub = document.getElementById('exam-sub');
      if (sub) sub.textContent = examSubText();
    }
  }

  // ---------- 答题卡 ----------
  function openSheet() {
    var isExam = currentPath() === '/exam';
    var run = isExam ? state.examActive : state.session;
    if (!run) return;
    var cells = run.ids.map(function (id, i) {
      var cls = 'sheet-cell';
      if (isExam) {
        if (run.answers[id]) cls += ' answered';
        if (run.marked[id]) cls += ' marked';
      } else {
        var r = run.fresh ? ((run.attempts || {})[id] || null) : record(id);
        if (r) cls += (r.correct ? ' ok' : ' bad');
      }
      if (i === run.idx) cls += ' current';
      return '<button type="button" class="' + cls + '" data-act="jump" data-i="' + i + '">' + (i + 1) + '</button>';
    }).join('');
    var legend = isExam
      ? '<span><i class="lg-cur"></i>当前</span><span><i class="lg-answered"></i>已答</span><span><i class="lg-marked"></i>标记不确定</span><span><i class="lg-idle"></i>未答</span>'
      : '<span><i class="lg-cur"></i>当前</span><span><i class="lg-ok"></i>做对</span><span><i class="lg-bad"></i>做错</span><span><i class="lg-idle"></i>未做</span>';
    document.getElementById('modal-root').innerHTML =
      '<div class="modal-backdrop" data-backdrop="1">' +
        '<div class="sheet" role="dialog" aria-modal="true" aria-label="题号">' +
          '<div class="sheet-head"><h2>' + (isExam ? '题号' : '跳到任意一题') + '</h2><button type="button" class="close" data-act="close-modal" aria-label="关闭">×</button></div>' +
          '<div class="sheet-legend">' + legend + '</div>' +
          '<div class="sheet-grid">' + cells + '</div>' +
          (isExam ? '<button type="button" class="btn primary block" data-act="exam-submit" style="margin-top:16px">交卷</button>' : '') +
        '</div>' +
      '</div>';
  }
  function closeModal() {
    var root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }
  function jumpTo(i) {
    var isExam = currentPath() === '/exam';
    var run = isExam ? state.examActive : state.session;
    if (!run || !run.ids[i]) return;
    run.idx = i;
    if (isExam) save(); else persistSession();
    closeModal();
    render();
    window.scrollTo(0, 0);
  }

  // ---------- 讲解 ----------
  function openExplain() {
    if (currentPath() === '/exam') { toast('考试中不看讲解，交卷后统一回看'); return; }
    var s = state.session;
    if (!s) return;
    var q = allById.get(s.ids[s.idx]);
    if (!q) return;
    var r = s.fresh ? ((s.attempts || {})[q.id] || null) : record(q.id);
    if (!r && !s.study) { toast('先做完这题再看讲解'); return; }
    var mine = r ? ('你的选择：' + r.sel + (r.correct ? '（正确）' : '（错误）')) : '背题模式：直接看答案';
    document.getElementById('modal-root').innerHTML =
      '<div class="modal-backdrop" data-backdrop="1">' +
        '<div class="sheet" role="dialog" aria-modal="true" aria-label="题目讲解">' +
          '<div class="sheet-head"><h2>讲解</h2><button type="button" class="close" data-act="close-modal" aria-label="关闭">×</button></div>' +
          '<div class="explain-who">' + esc(qChapterTitle(q)) + ' · 单选题</div>' +
          '<div class="explain-mine">' + esc(mine) + '</div>' +
          '<div class="explain-body">' + explanationHtml(q) + '</div>' +
        '</div>' +
      '</div>';
  }

  // ---------- 搜索 ----------
  function searchHits(kw) {
    var k = String(kw || '').trim().toLowerCase();
    if (!k) return [];
    return DATA.filter(function (q) {
      var hay = q.stem + ' ' + Object.keys(q.options).map(function (x) { return q.options[x]; }).join(' ') + ' ' + chOf(q.ci).title;
      return hay.toLowerCase().indexOf(k) >= 0;
    });
  }
  function hl(text, kw) {
    var t = esc(text);
    var k = esc(kw);
    if (!k) return t;
    try {
      return t.replace(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), function (m) { return '<mark>' + m + '</mark>'; });
    } catch (e) { return t; }
  }
  function viewSearch() {
    return '<div class="page-head"><h1>搜索题目</h1><p>按题干、选项或章节名搜索，共 ' + DATA.length + ' 题。</p></div>' +
      '<div class="search-box">' + icon('search') +
        '<input id="search-input" type="search" placeholder="输入关键词，比如：光化学烟雾、OR 值、矽肺" autocomplete="off" enterkeyhint="search" aria-label="搜索题目">' +
      '</div>' +
      '<div id="search-results"><div class="search-empty">输入关键词开始搜索</div></div>';
  }
  function renderSearch() {
    var input = document.getElementById('search-input');
    var box = document.getElementById('search-results');
    if (!input || !box) return;
    var kw = input.value.trim();
    if (!kw) {
      box.innerHTML = '<div class="search-empty">输入关键词开始搜索，比如「光化学烟雾」「OR 值」「矽肺」</div>';
      return;
    }
    var hits = searchHits(kw);
    if (!hits.length) {
      box.innerHTML = '<div class="search-empty">没有找到相关题目，换个关键词试试</div>';
      return;
    }
    var shown = hits.slice(0, 60);
    var list = shown.map(function (q) {
      return '<button type="button" class="search-item" data-act="search-open" data-id="' + q.id + '">' +
        '<span class="si-ch">' + esc(chOf(q.ci).title) + '</span>' +
        '<span class="si-stem">' + hl(q.stem, kw) + '</span></button>';
    }).join('');
    box.innerHTML = '<div class="search-count">找到 ' + hits.length + ' 道题' + (hits.length > shown.length ? '（先显示前 ' + shown.length + ' 道，换个更具体的关键词试试）' : '') + '</div>' +
      '<div class="search-list">' + list + '</div>';
  }
  function openSearchResult(id) {
    var input = document.getElementById('search-input');
    var kw = input ? input.value.trim() : '';
    var hits = searchHits(kw);
    if (!hits.length) return;
    var ids = hits.map(function (q) { return q.id; });
    startSession(ids, '搜索：' + (kw || '题目'), { kind: 'search', idx: Math.max(0, ids.indexOf(id)) });
  }

  // ---------- 设置 / 数据 ----------
  function applySettings() {
    var th = state.settings.theme;
    document.documentElement.dataset.theme = th === 'auto' ? '' : th;
    document.documentElement.style.setProperty('--font-scale', state.settings.font === 'large' ? '1.12' : '1');
  }
  function toggleSetting(key) {
    if (key !== 'autoNext' && key !== 'autoExplain') return;
    state.settings[key] = !state.settings[key];
    save(); render();
  }
  function viewSettings() {
    var s = state.settings;
    return '<div class="page-head"><h1>设置</h1><p>偏好和做题记录都保存在这台设备的浏览器里。</p></div>' +
      '<div class="panel">' +
        '<h2>外观</h2>' +
        '<div class="setting-row"><div class="sr-main"><b>主题</b><span>跟随系统，或固定浅色 / 深色</span></div>' +
          '<div class="seg" role="group" aria-label="主题">' +
            '<button type="button" class="' + (s.theme === 'auto' ? 'on' : '') + '" data-act="theme" data-v="auto">跟随</button>' +
            '<button type="button" class="' + (s.theme === 'light' ? 'on' : '') + '" data-act="theme" data-v="light">浅色</button>' +
            '<button type="button" class="' + (s.theme === 'dark' ? 'on' : '') + '" data-act="theme" data-v="dark">深色</button>' +
          '</div></div>' +
        '<div class="setting-row"><div class="sr-main"><b>题目字号</b><span>题干放大一点，躺着看也舒服</span></div>' +
          '<div class="seg" role="group" aria-label="题目字号">' +
            '<button type="button" class="' + (s.font === 'standard' ? 'on' : '') + '" data-act="font" data-v="standard">标准</button>' +
            '<button type="button" class="' + (s.font === 'large' ? 'on' : '') + '" data-act="font" data-v="large">大</button>' +
          '</div></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>答题</h2>' +
        '<div class="setting-row"><div class="sr-main"><b>答对自动下一题</b><span>答对后约 0.85 秒自动跳到下一题，只对练习生效</span></div>' +
          '<button type="button" class="switch" role="switch" aria-checked="' + s.autoNext + '" aria-label="答对自动下一题" data-act="toggle" data-key="autoNext"></button></div>' +
        '<div class="setting-row"><div class="sr-main"><b>答完自动展开解析</b><span>关着时答完只判分，点「讲解」才看解析；背题模式始终展开</span></div>' +
          '<button type="button" class="switch" role="switch" aria-checked="' + s.autoExplain + '" aria-label="答完自动展开解析" data-act="toggle" data-key="autoExplain"></button></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>数据</h2>' +
        '<div class="setting-row"><div class="sr-main"><b>导出记录</b><span>做题进度、错题本、收藏、随机顺序、考试成绩、知识点背诵和学习通作业题记录</span></div>' +
          '<button type="button" class="btn small ghost" data-act="export">导出</button></div>' +
        '<div class="setting-row"><div class="sr-main"><b>导入记录</b><span>支持旧版刷题页面导出的记录文件</span></div>' +
          '<button type="button" class="btn small ghost" data-act="import">导入</button></div>' +
        '<div class="setting-row"><div class="sr-main"><b>重置全部进度</b><span>清空记录、错题本、考试、收藏、知识点背诵和设置</span></div>' +
          '<button type="button" class="btn small danger" data-act="reset">重置</button></div>' +
      '</div>' +
      '<div class="panel about">' +
        '<h2>关于</h2>' +
        '<p>题库来源：《预防医学-习题(1).pdf》，共 ' + DATA.length + ' 题，按教材章节整理、逐题核对。</p>' +
        '<p>站点版本 <code>' + esc(META.version) + '</code> · 题库更新于 ' + esc(META.updatedAt) + '</p>' +
        '<p>进度只存在本机浏览器里；换设备或清缓存前，记得先导出。</p>' +
        '<p><button type="button" class="btn small ghost" data-act="check-update">检查更新</button></p>' +
      '</div>';
  }
  function exportData() {
    var payload = { app: 'yufang-quiz', kind: 'progress-backup', exportedAt: new Date().toISOString(), store: state };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    a.href = url;
    a.download = '预防医学刷题记录-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('记录已导出，收好这个文件');
  }
  function importData() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result));
          if (data && data.app && data.app !== 'yufang-quiz') throw new Error('wrong-app');
          var raw = (data && data.store) ? data.store : data;
          if (!raw || typeof raw !== 'object' || !raw.records || typeof raw.records !== 'object') throw new Error('bad');
          var next = normalizeState(raw);
          var count = Object.keys(next.records).length;
          var msg = '这份备份里有 ' + count + ' 题的作答记录' +
            (data.exportedAt ? '（导出于 ' + String(data.exportedAt).slice(0, 10) + '）' : '') +
            '。导入会覆盖当前这台设备上的全部进度、错题本、收藏和考试成绩，确认吗？';
          if (!window.confirm(msg)) return;
          state = next;
          annoUndo = {};
          save();
          applySettings();
          closeModal();
          go('#/home');
          toast('记录已导入，进度恢复了');
        } catch (e) {
          toast('这个文件读不了，确认是导出的记录文件');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }
  function resetAll() {
    if (!window.confirm('会清空所有做题记录、错题本、随机顺序、模拟考试成绩、收藏、知识点背诵记录、学习通作业题记录和设置，确定吗？此操作不能撤销——想留底先点「导出记录」。')) return;
    cancelAutoNext();
    state = defaultState();
    annoUndo = {};
    annoOn = false;
    save();
    applySettings();
    closeModal();
    go('#/home');
    toast('已重置');
  }

  // ---------- 更新提示 ----------
  function isNewerVersion(remote, local) {
    var r = String(remote).split('.').map(Number);
    var l = String(local).split('.').map(Number);
    for (var i = 0; i < Math.max(r.length, l.length); i++) {
      var a = r[i] || 0, b = l[i] || 0;
      if (a !== b) return a > b;
    }
    return false;
  }
  function checkUpdate(manual) {
    if (location.protocol === 'file:' && !window.FocusStudy) {
      if (manual) toast('这是离线文件，不会自动更新');
      return;
    }
    fetch('version.json?ts=' + Date.now(), { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('http');
      return res.json();
    }).then(function (v) {
      if (v && v.version && isNewerVersion(v.version, META.version)) {
        showUpdate(v);
        if (manual) toast('发现新版本，点下面的提示刷新');
      } else if (manual) {
        toast('已经是最新版本');
      }
    }).catch(function () {
      if (manual) toast('检查更新失败，联网后再试试');
    });
  }
  function showUpdate(v) {
    var bar = document.getElementById('update-bar');
    if (!bar) return;
    bar.hidden = false;
    bar.innerHTML = '<span>网站有更新' + (v.notes ? '：' + esc(v.notes) : '') + '</span>' +
      '<button type="button" class="reload" data-act="update-reload">刷新</button>' +
      '<button type="button" class="dismiss" data-act="update-dismiss" aria-label="关闭">×</button>';
  }
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.protocol !== 'http:') return;
    try {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        reg.update().catch(function () {});
      }).catch(function () {});
    } catch (e) { /* ignore */ }
  }

  // ---------- 渲染 ----------
  function render() {
    if (!APP) return;
    var path = currentPath();
    if (path !== '/practice' && path !== '/exam') annoOn = false;

    // 考试超时：自动交卷
    if (state.examActive && state.examActive.deadline && Date.now() >= state.examActive.deadline) {
      finalizeExam(true);
      return;
    }

    var view = 'home';
    var html = '';
    if (path === '/home' || path === '/') {
      html = viewHome(); view = 'home';
    } else if (path === '/question') {
      html = FocusStudy.question(allById.get(hashParam('id')),esc,false); view = 'search';
    } else if (path === '/custom') {
      html = viewCustom();
    } else if (path === '/xuetong') {
      html = viewXuetong(); view = 'xuetong';
    } else if (path === '/knowledge') {
      html = viewKnowledge(); view = 'knowledge';
    } else if (path === '/practice') {
      if (!state.session || !state.session.ids.length) { location.replace('#/home'); return; }
      html = viewPractice(); view = 'practice';
    } else if (path === '/summary') {
      if (!state.lastGroup) { location.replace('#/home'); return; }
      html = viewSummary(); view = 'summary';
    } else if (path === '/wrong') {
      html = viewWrong('wrong'); view = 'wrong';
    } else if (path === '/starred') {
      html = viewWrong('star'); view = 'wrong';
    } else if (path === '/report' || path === '/stats') {
      html = viewReport(); view = 'report';
    } else if (path === '/exam') {
      if (state.examActive) { html = viewExamRun(); } else { html = viewExamSetup(); }
      view = 'exam';
    } else if (path === '/exam/result') {
      if (!state.lastExam) { location.replace('#/exam'); return; }
      html = viewExamResult(); view = 'exam';
    } else if (path === '/settings') {
      html = viewSettings(); view = 'settings';
    } else if (path === '/search') {
      html = viewSearch(); view = 'search';
    } else {
      location.replace('#/home'); return;
    }

    document.body.dataset.view = view;
    document.body.dataset.anno = (annoOn && (path === '/practice' || path === '/exam')) ? 'on' : '';
    APP.innerHTML = html;
    setActiveNav(path);
    FocusStudy.prevention(APP,path,state,state.session && allById.get(state.session.ids[state.session.idx]));
    initAnnotationLayers();
    if (path === '/search') {
      renderSearch();
      var inp = document.getElementById('search-input');
      if (inp) inp.focus();
    }
  }

  // ---------- 事件 ----------
  var searchTimer = null;

  function onKey(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;

    if (document.getElementById('modal-root').children.length) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      return;
    }
    var path = currentPath();
    var key = e.key.toLowerCase();

    if (path === '/knowledge' && (e.key === ' ' || e.key === 'Enter')) {
      var kp = e.target && e.target.closest ? e.target.closest('[data-act="know-point"]') : null;
      if (kp) {
        e.preventDefault();
        var kk = kp.getAttribute('data-key');
        if (kk) { if (knowOpen[kk]) delete knowOpen[kk]; else knowOpen[kk] = true; render(); }
      }
      return;
    }

    if (path === '/practice') {
      var s = state.session;
      if (!s) return;
      var q = allById.get(s.ids[s.idx]);
      if (!q) return;
      var letters = Object.keys(q.options).sort();
      var li = -1;
      if (/^[1-9]$/.test(e.key)) li = Number(e.key) - 1;
      else if (/^[a-e]$/.test(key)) li = key.charCodeAt(0) - 97;
      if (li >= 0 && li < letters.length) {
        e.preventDefault();
        if (s.study) { toast('背题模式：点上方「刷题」后再作答'); return; }
        tapOption(letters[li]);
        return;
      }
      if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
    } else if (path === '/exam') {
      var ex = state.examActive;
      if (!ex) return;
      var eq = byId.get(ex.ids[ex.idx]);
      if (!eq) return;
      var eLetters = Object.keys(eq.options).sort();
      var ei = -1;
      if (/^[1-9]$/.test(e.key)) ei = Number(e.key) - 1;
      else if (/^[a-e]$/.test(key)) ei = key.charCodeAt(0) - 97;
      if (ei >= 0 && ei < eLetters.length) { e.preventDefault(); examPick(eLetters[ei]); return; }
      if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); examNext(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); examPrev(); }
    }
  }

  function onClick(e) {
    if (e.target && e.target.dataset && e.target.dataset.backdrop) { closeModal(); return; }
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.dataset.act;
    switch (act) {
      case 'random': doRandom(); break;
      case 'reshuffle': doReshuffle(); break;
      case 'wrong-practice': doWrong(); break;
      case 'unseen': doUnseen(); break;
      case 'resume': go('#/practice'); break;
      case 'chapter': startChapterByName(el.dataset.name); break;
      case 'custom-toggle': toggleCustomChapter(el.dataset.name); break;
      case 'custom-all': setCustomAll(true); break;
      case 'custom-clear': setCustomAll(false); break;
      case 'custom-drill': startCustom(false, false); break;
      case 'custom-study': startCustom(true, false); break;
      case 'custom-reshuffle': startCustom(false, true); break;
      case 'xt-random': doXtRandom(); break;
      case 'xt-reshuffle': doXtReshuffle(); break;
      case 'xt-wrong': doXtWrong(); break;
      case 'xt-study-all': startXtStudyAll(); break;
      case 'xt-chapter': startXtChapterByName(el.dataset.name); break;
      case 'xt-study-chapter': startXtStudyChapterByName(el.dataset.name); break;
      case 'xt-chapter-restart': restartXtChapter(el.dataset.name); break;
      case 'to-xuetong': go('#/xuetong'); break;
      case 'know-chapter':
        knowCurrentCi = Number(el.dataset.ci);
        knowMasked = false;
        knowOpen = {};
        go('#/knowledge?ch=' + el.dataset.ci);
        break;
      case 'know-mask':
        knowMasked = !knowMasked;
        knowOpen = {};
        render();
        break;
      case 'know-point': {
        if (!knowMasked) break;
        var kk = el.getAttribute('data-key');
        if (!kk) break;
        if (knowOpen[kk]) delete knowOpen[kk]; else knowOpen[kk] = true;
        render();
        break;
      }
      case 'know-to-quiz': {
        var kci = Number(el.dataset.ci);
        if (kci) { state.knowledge[kci] = Date.now(); save(); }
        startChapterByName(el.dataset.name);
        setTimeout(function () { toast('这章知识点已记为背完，开始刷题'); }, 120);
        break;
      }
      case 'chapter-restart': restartChapter(el.dataset.name); break;
      case 'study-chapter': startStudyChapterByName(el.dataset.name); break;
      case 'mode-quiz': setStudyMode(false); break;
      case 'mode-study': setStudyMode(true); break;
      case 'study-to-quiz':
        if (state.lastGroup) {
          var sq = state.lastGroup;
          startSession(sq.ids.slice(), sq.title, { kind: sq.kind, filter: sq.filter, chapter: sq.chapter, idx: 0, fresh: true });
        }
        break;
      case 'to-home':
        if (currentPath() === '/exam' && state.examActive) {
          go('#/home');
          toast('考试计时继续，回来点「模拟考试」接着答');
        } else go('#/home');
        break;
      case 'opt': tapOption(el.dataset.k); break;
      case 'submit-multi': submitMulti(); break;
      case 'next': goNext(); break;
      case 'prev': goPrev(); break;
      case 'sheet': openSheet(); break;
      case 'close-modal': closeModal(); break;
      case 'jump': jumpTo(Number(el.dataset.i)); break;
      case 'explain': openExplain(); break;
      case 'toggle-explain': {
        var det = el.closest ? el.closest('details') : null;
        explainState = { qid: el.dataset.id, open: det ? !det.open : true };
        break;
      }
      case 'star': toggleStar(el.dataset.id); break;
      case 'anno-toggle': toggleAnno(); break;
      case 'anno-tool': setAnnoTool(el.dataset.tool); break;
      case 'anno-color': setAnnoColor(el.dataset.color); break;
      case 'anno-size': setAnnoSize(Number(el.dataset.size)); break;
      case 'anno-undo': undoAnno(); break;
      case 'anno-clear': clearAnno(); break;
      case 'master': masterQuestion(el.dataset.id); break;
      case 'single': startSingle(el.dataset.id); break;
      case 'summary-wrong':
        if (state.lastGroup) {
          var sg = state.lastGroup;
          var sids = sg.ids.filter(function (id) { var r = record(id); return !!(r && r.inWrong); });
          if (!sids.length) { toast('本组没有错题'); break; }
          startSession(sids, sg.title + ' · 错题', { fresh: true });
        }
        break;
      case 'summary-again':
        if (state.lastGroup) {
          var g = state.lastGroup;
          startSession(g.ids.slice(), g.title, { kind: g.kind, filter: g.filter, chapter: g.chapter, idx: 0, study: !!g.study, fresh: !g.study });
        }
        break;
      case 'exam-count':
        state.settings.examCount = clamp(Number(el.dataset.v) || 50, 1, DATA.length);
        save(); render();
        break;
      case 'exam-minutes':
        state.settings.examMinutes = clamp(Number(el.dataset.v) || 0, 0, 300);
        save(); render();
        break;
      case 'exam-start': startExam(); break;
      case 'exam-pick': examPick(el.dataset.k); break;
      case 'exam-prev': examPrev(); break;
      case 'exam-next': examNext(); break;
      case 'exam-mark': examMark(); break;
      case 'exam-submit': openExamSubmit(); break;
      case 'exam-submit-ok': closeModal(); finalizeExam(false); break;
      case 'exam-abandon': abandonExam(); break;
      case 'exam-again': startExam(); break;
      case 'review-all': reviewWrongOnly = false; render(); break;
      case 'review-wrong': reviewWrongOnly = true; render(); break;
      case 'theme':
        state.settings.theme = el.dataset.v;
        save(); applySettings(); render();
        break;
      case 'font':
        state.settings.font = el.dataset.v;
        save(); applySettings(); render();
        break;
      case 'toggle': toggleSetting(el.dataset.key); break;
      case 'export': exportData(); break;
      case 'import': importData(); break;
      case 'reset': resetAll(); break;
      case 'check-update': checkUpdate(true); break;
      case 'update-reload': {
        var done = function () { location.reload(); };
        if (window.caches && caches.keys) {
          caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (k) { return k.indexOf('studyhub-yufang-') === 0; })
              .map(function (k) { return caches.delete(k); }));
          }).then(done, done);
          setTimeout(done, 1500);
        } else done();
        break;
      }
      case 'update-dismiss': { var bar = document.getElementById('update-bar'); if (bar) bar.hidden = true; break; }
      case 'search-open': openSearchResult(el.dataset.id); break;
      default: break;
    }
  }

  function bindEvents() {
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('input', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('anno-note-input')) {
        var qid = e.target.getAttribute('data-qid');
        if (qid) {
          var a = ensureAnno(qid);
          a.note = e.target.value.slice(0, 4000);
          if (!a.strokes.length && !a.noteStrokes.length && !a.note) delete state.anno[qid];
          scheduleSave();
        }
      } else if (e.target && e.target.id === 'search-input') {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(renderSearch, 120);
      }
    });
    window.addEventListener('hashchange', function () {
      flushNoteSave();
      var t = document.getElementById('toast');
      if (t) t.classList.remove('show');
      render();
      window.scrollTo(0, 0);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) flushNoteSave();
      else checkUpdate();
    });
    window.addEventListener('pagehide', flushNoteSave);
  }

  // ---------- 启动 ----------
  function init() {
    if (location.protocol === 'file:' && !window.FocusStudy) {
      var hubBack = document.querySelector('.hub-back-link');
      if (hubBack) hubBack.setAttribute('href', 'https://hana0-byt.github.io/yufang-quiz/');
    }
    applySettings();
    bindEvents();
    if (state.examActive && state.examActive.deadline && Date.now() >= state.examActive.deadline) {
      finalizeExam(true);
    } else {
      render();
    }
    setInterval(tickExam, 1000);
    registerSW();
    checkUpdate();
    setInterval(checkUpdate, 60000);
  }
  init();
})();
