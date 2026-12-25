/* 刷题批注：右侧可折叠悬浮工具栏，钢笔/荧光笔/橡皮/撤销/清空/颜色/粗细。
   按题目 id 单独存 localStorage（study-anno-<course>），刷新/重开仍在，并入云同步键。 */
(function () {
  'use strict';
  var course = (document.body && document.body.dataset.course) || location.pathname.split('/').filter(Boolean).pop() || 'quiz';
  var KEY = 'study-anno-' + course;
  var SET_KEY = 'study-anno-settings';
  var POS_KEY = 'study-anno-position-v2-' + course;
  var COLORS = ['#c0392b', '#1d4ed8', '#111827', '#15803d', '#d97706'];
  var SIZES = [2, 4, 8];
  var settings = { tool: 'pen', color: COLORS[0], size: 1 };
  try { var s = JSON.parse(localStorage.getItem(SET_KEY) || 'null'); if (s) settings = Object.assign(settings, s); } catch (e) {}
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveAll(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) {} }
  var undoStack = {}; // qid -> [strokes snapshot]

  function draw(ctx, strokes, W, H) {
    strokes.forEach(function (st) {
      var p = st.p; if (!p || p.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = st.c; ctx.fillStyle = st.c;
      ctx.lineWidth = st.t === 'hi' ? st.w * 3 : st.w;
      ctx.globalAlpha = st.t === 'hi' ? 0.32 : 1;
      if (p.length === 2) {
        ctx.beginPath(); ctx.arc(p[0] * W, p[1] * H, Math.max(0.8, ctx.lineWidth / 2), 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(p[0] * W, p[1] * H);
        for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * W, p[i + 1] * H);
        ctx.stroke();
      }
      ctx.restore();
    });
  }
  function segDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    if (!dx && !dy) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  function hit(st, pt, W, H) {
    var p = st.p, px = pt[0] * W, py = pt[1] * H, th = Math.max(10, st.w + 6);
    if (p.length === 2) return Math.hypot(px - p[0] * W, py - p[1] * H) <= th;
    for (var i = 2; i < p.length; i += 2) {
      if (segDist(px, py, p[i - 2] * W, p[i - 1] * H, p[i] * W, p[i + 1] * H) <= th) return true;
    }
    return false;
  }

  function enhance(card) {
    if (!card || card.dataset.annoReady) return;
    var qid = card.getAttribute('data-qid');
    if (!qid) return;
    card.dataset.annoReady = '1';
    card.classList.add('anno-host');
    var canvas = document.createElement('canvas');
    canvas.className = 'anno-layer';
    canvas.setAttribute('aria-hidden', 'true');
    card.appendChild(canvas);

    var bar = document.createElement('div');
    bar.className = 'anno-side collapsed';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', '批注工具栏');
    bar.innerHTML =
      '<button type="button" class="anno-toggle" data-anno="toggle" aria-expanded="false" title="批注">✎<span>批注</span></button>' +
      '<div class="anno-tools">' +
      '<button type="button" data-anno="tool" data-tool="pen" title="钢笔">钢笔</button>' +
      '<button type="button" data-anno="tool" data-tool="hi" title="荧光笔">荧光</button>' +
      '<button type="button" data-anno="tool" data-tool="eraser" title="橡皮">橡皮</button>' +
      '<button type="button" data-anno="undo" title="撤销">撤销</button>' +
      '<button type="button" data-anno="clear" title="清空">清空</button>' +
      '<div class="anno-colors" aria-label="颜色">' + COLORS.map(function (c) {
        return '<button type="button" data-anno="color" data-color="' + c + '" title="颜色" style="background:' + c + '"></button>';
      }).join('') + '</div>' +
      '<div class="anno-sizes" aria-label="粗细">' + SIZES.map(function (w, i) {
        return '<button type="button" data-anno="size" data-size="' + i + '" title="粗细"><i style="height:' + (2 + i * 2) + 'px"></i></button>';
      }).join('') + '</div>' +
      '<button type="button" data-anno="done" title="收起">收起</button>' +
      '</div>';
    card.appendChild(bar);

    // 工具栏是可拖动的浮动控件，位置按课程记住，避免遮住题干时只能忍着。
    bar.style.position = 'fixed';
    bar.style.right = 'auto';
    bar.style.bottom = 'auto';
    var drag = null, suppressToggleClick = false;
    function readBarPosition() {
      try {
        var p = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
      } catch (e) {}
      return { x: Math.max(6, window.innerWidth - 52), y: Math.max(88, Math.round(window.innerHeight * 0.42)) };
    }
    function placeBar(x, y) {
      var maxX = Math.max(8, window.innerWidth - bar.offsetWidth - 8);
      var maxY = Math.max(8, window.innerHeight - bar.offsetHeight - 8);
      var nx = Math.max(8, Math.min(maxX, x));
      var ny = Math.max(8, Math.min(maxY, y));
      bar.style.left = Math.round(nx) + 'px';
      bar.style.top = Math.round(ny) + 'px';
      return { x: nx, y: ny };
    }
    function rememberBar() {
      var r = bar.getBoundingClientRect();
      var p = placeBar(r.left, r.top);
      try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch (e) {}
    }
    function finishDrag(e) {
      if (!drag) return;
      if (e && e.pointerId !== drag.id) return;
      suppressToggleClick = drag.moved;
      if (drag.moved) rememberBar();
      try { bar.querySelector('.anno-toggle').releasePointerCapture(drag.id); } catch (err) {}
      drag = null;
    }
    var toggle = bar.querySelector('.anno-toggle');
    toggle.title = '点击打开，拖动调整位置';
    toggle.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var r = bar.getBoundingClientRect();
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: r.left, y: r.top, moved: false };
      try { toggle.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      e.stopPropagation();
    });
    toggle.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      placeBar(drag.x + dx, drag.y + dy);
      e.preventDefault();
      e.stopPropagation();
    });
    toggle.addEventListener('pointerup', finishDrag);
    toggle.addEventListener('pointercancel', finishDrag);
    toggle.addEventListener('click', function (e) {
      if (!suppressToggleClick) return;
      suppressToggleClick = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);

    var ctx = canvas.getContext('2d');
    function strokes() { var d = load(); return Array.isArray(d[qid]) ? d[qid] : []; }
    function redraw() {
      var r = card.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var W = Math.max(1, r.width), H = Math.max(1, r.height);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      draw(ctx, strokes(), W, H);
    }
    function refreshBar() {
      bar.querySelectorAll('[data-tool]').forEach(function (b) { b.classList.toggle('on', settings.tool === b.dataset.tool); });
      bar.querySelectorAll('[data-color]').forEach(function (b) { b.classList.toggle('on', settings.color === b.dataset.color && settings.tool !== 'eraser'); });
      bar.querySelectorAll('[data-size]').forEach(function (b) { b.classList.toggle('on', settings.size === +b.dataset.size); });
    }
    function setOpen(open) {
      bar.classList.toggle('collapsed', !open);
      card.classList.toggle('anno-active', open);
      canvas.classList.toggle('active', open);
      bar.querySelector('.anno-toggle').setAttribute('aria-expanded', String(open));
      if (open) { try { var sel = window.getSelection(); if (sel) sel.removeAllRanges(); } catch (e) {} }
      refreshBar(); redraw();
      requestAnimationFrame(function () {
        var r = bar.getBoundingClientRect();
        var p = placeBar(r.left, r.top);
        try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch (e) {}
      });
    }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-anno]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var act = b.dataset.anno;
      if (act === 'toggle') setOpen(bar.classList.contains('collapsed'));
      else if (act === 'done') setOpen(false);
      else if (act === 'tool') { settings.tool = b.dataset.tool; saveSettings(); refreshBar(); }
      else if (act === 'color') { settings.color = b.dataset.color; if (settings.tool === 'eraser') settings.tool = 'pen'; saveSettings(); refreshBar(); }
      else if (act === 'size') { settings.size = +b.dataset.size; saveSettings(); refreshBar(); }
      else if (act === 'undo') {
        var stack = undoStack[qid] || [];
        if (!stack.length) return;
        var d = load(); d[qid] = stack.pop();
        if (!d[qid].length) delete d[qid];
        saveAll(d); redraw();
      } else if (act === 'clear') {
        var cur = strokes(); if (!cur.length) return;
        if (!window.confirm('清空这道题的批注？')) return;
        (undoStack[qid] = undoStack[qid] || []).push(cur);
        var d2 = load(); delete d2[qid]; saveAll(d2); redraw();
      }
    });
    // 防平板长按选中/复制菜单
    ['contextmenu', 'selectstart'].forEach(function (ev) {
      card.addEventListener(ev, function (e) { if (card.classList.contains('anno-active')) e.preventDefault(); });
    });

    var drawing = null, erasing = false;
    function point(e) {
      var r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    }
    function pushUndo() {
      var stack = undoStack[qid] || (undoStack[qid] = []);
      stack.push(strokes().slice());
      if (stack.length > 30) stack.shift();
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (!canvas.classList.contains('active')) return;
      e.preventDefault(); e.stopPropagation();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      pushUndo();
      if (settings.tool === 'eraser') {
        erasing = true;
        var rr = canvas.getBoundingClientRect(), W = rr.width, H = rr.height, pt = point(e);
        var d = load(); var arr = (d[qid] || []).filter(function (st) { return !hit(st, pt, W, H); });
        if (arr.length) d[qid] = arr; else delete d[qid];
        saveAll(d); redraw();
      } else {
        drawing = { t: settings.tool, c: settings.color, w: SIZES[settings.size], p: point(e) };
      }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!canvas.classList.contains('active')) return;
      e.preventDefault();
      var pt = point(e);
      if (erasing) {
        var rr = canvas.getBoundingClientRect(), W = rr.width, H = rr.height;
        var d = load(); var arr = (d[qid] || []).filter(function (st) { return !hit(st, pt, W, H); });
        if (arr.length) d[qid] = arr; else delete d[qid];
        saveAll(d); redraw();
      } else if (drawing) {
        var p = drawing.p;
        if (Math.hypot(pt[0] - p[p.length - 2], pt[1] - p[p.length - 1]) > 0.002) {
          p.push(pt[0], pt[1]);
          redraw();
          var rr = canvas.getBoundingClientRect();
          draw(ctx, [drawing], rr.width, rr.height);
        }
      }
    });
    function finish(e) {
      if (drawing) {
        var d = load(); var arr = Array.isArray(d[qid]) ? d[qid] : [];
        arr.push(drawing); d[qid] = arr; saveAll(d);
        drawing = null; redraw();
      }
      erasing = false;
      if (e) { try { canvas.releasePointerCapture(e.pointerId); } catch (err) {} }
    }
    canvas.addEventListener('pointerup', finish);
    canvas.addEventListener('pointercancel', finish);
    canvas.addEventListener('lostpointercapture', finish);

    if (window.ResizeObserver) new ResizeObserver(redraw).observe(card);
    window.addEventListener('resize', redraw);
    refreshBar();
    requestAnimationFrame(function () {
      var p = readBarPosition();
      placeBar(p.x, p.y);
      try { localStorage.setItem(POS_KEY, JSON.stringify({ x: parseFloat(bar.style.left), y: parseFloat(bar.style.top) })); } catch (e) {}
    });
    // 讲解展开/收起改变卡高时重绘
    card.addEventListener('toggle', redraw, true);
  }

  function scan() { document.querySelectorAll('.qcard[data-qid]').forEach(enhance); }
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  window.StudyAnnotate = { scan: scan, key: KEY };
})();
