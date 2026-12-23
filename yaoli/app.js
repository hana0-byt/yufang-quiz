(function(){
'use strict';
var VERSION='1.1.0';
var Q=window.YAOLI.quiz, SHORT=window.YAOLI.short;
var KEY='yaoli-yati-v1';
var state={done:{},wrong:{}};
try{var raw=localStorage.getItem(KEY);if(raw){var p=JSON.parse(raw);if(p&&p.done)state=p;}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var app=document.getElementById('app');
var session=null;
function groups(){var m={},order=[];Q.forEach(function(q,i){if(!m[q.group]){m[q.group]=[];order.push(q.group);}m[q.group].push(i);});return order.map(function(g){return{name:g,idx:m[g]};});}
function doneCount(){return Object.keys(state.done).length;}
function setNav(name){
  document.querySelectorAll('[data-nav]').forEach(function(a){
    a.classList.toggle('active',a.getAttribute('data-nav')===name);
  });
}
function home(){
  setNav('home');
  var dc=doneCount(), wc=Object.keys(state.wrong).length;
  var g=groups().map(function(x){
    var d=x.idx.filter(function(i){return state.done[Q[i].id];}).length;
    return '<button class="group" data-group="'+esc(x.name)+'">'+esc(x.name)+
      '<small>'+x.idx.length+' 题 · 已做 '+d+' / '+x.idx.length+'</small>'+
      '<span class="progress"><i style="width:'+(x.idx.length?d/x.idx.length*100:0)+'%"></i></span></button>';
  }).join('');
  app.innerHTML=
  '<section class="hero rise"><span class="hero-watermark" aria-hidden="true">药</span>'+
  '<div class="eyebrow">PHARMACOLOGY · 期末押题</div>'+
  '<h1>药理学 · 押题专区</h1>'+
  '<p>按老师最后一课录音重点PPT的 7 组考点 + 平时作业风格，从 1751 题里蒸馏出 240 题。先把老师点名的考点背熟，再刷这里。</p>'+
  '<div class="hero-chips"><span class="hero-chip">押题 <b>240</b> 题</span>'+
  '<span class="hero-chip">单选 200 · 多选 40</span><span class="hero-chip">简答自测 <b>12</b> 题</span>'+
  '<span class="hero-chip">已做 <b>'+dc+'</b> / 240</span></div></section>'+
  '<div class="jump rise rise-1">'+
  '<a class="hot" href="#/quiz?mode=random">🎲 押题240随机刷<small>点这里开始刷</small></a>'+
  '<a href="#/short">📝 简答12<small>PPT自测原题 · 直达</small></a>'+
  '<a href="#/quiz?mode=order">顺序刷<small>按 7 组考点顺序</small></a>'+
  '<a href="#/quiz?mode=recite">背题模式<small>直接看答案解析</small></a></div>'+
  '<div class="card rise rise-2"><div class="stat-row">'+
  '<div class="stat"><b>'+dc+' / '+Q.length+'</b><span>押题已做</span></div>'+
  '<div class="stat"><b>'+wc+'</b><span>错题本</span></div>'+
  '<div class="stat"><b>'+Math.round(dc/Q.length*100)+'%</b><span>完成度</span></div></div>'+
  '<div class="progress"><i style="width:'+(dc/Q.length*100)+'%"></i></div>'+
  '<div class="row"><a class="btn" href="#/wrong">只刷错题</a>'+
  '<button class="btn ghost" id="reset">清空记录</button></div></div>'+
  '<div class="card rise rise-3"><div class="eyebrow">为什么这么押</div><h2 style="margin-top:8px">押题说明</h2>'+
  '<p><b>题库来源：</b>医不帮临床期末题库 · 药理学 1751 题（名校本科 / 执医 / 执助原题，答案解析原样未改）。</p>'+
  '<p><b>押题依据（不是按题库频率）：</b>①老师最后一课录音整理的 45 页重点PPT——7 组考点与强调程度（耐药四机制、糖皮质激素、列净、ACEI/ARB、硝酸甘油、首过效应、量效关系、毛果芸香碱、BZD对比、吗啡呼吸抑制被点名）；②平时作业 / 测验风格——基础概念、首选药、不良反应，20 单选 + 5 多选。</p>'+
  '<p><b>权重配比（240题）：</b>抗菌48 &gt; 激素与降糖42 &gt; 心血管36 = 传出神经36 &gt; 药动30 &gt; 药效24 = 中枢与镇痛24。抗菌 / 内分泌测验整套考过所以最重；中枢PPT只有 3 页所以最轻；PPT没讲的抗癫痫 / 局麻 / 抗肿瘤不押。</p>'+
  '<p><b>选法：</b>PPT点名关键词强加权 → 作业风格词（首选 / 不良反应 / 禁忌 / 中毒 / 解救）→ 名校本科原题优先 → 章节上限防霸榜。每题答完都能看到这道题的押题理由。</p>'+
  '<p class="meta">押题是按重点蒸馏的高频基础题，不保证原题重现；考试以老师课件为准。</p></div>'+
  '<div class="section-head"><div><div class="eyebrow">GROUPS</div><h2>按考点组刷</h2></div><p>7 组 · 点一组开始</p></div>'+
  '<div class="groups">'+g+'</div>'+
  '<p class="foot" style="margin-top:26px">按老师录音重点PPT（7组考点）+ 平时作业风格蒸馏 · 进度只存在自己的浏览器里</p>';
  app.querySelectorAll('[data-group]').forEach(function(b){b.onclick=function(){start('group',b.getAttribute('data-group'));};});
  document.getElementById('reset').onclick=function(){if(confirm('清空药理押题记录？')){state={done:{},wrong:{}};save();home();}};
}
function start(mode,group){
  setNav(mode==='wrong'?'wrong':'quiz');
  var idx=Q.map(function(_,i){return i;});
  if(mode==='group')idx=idx.filter(function(i){return Q[i].group===group;});
  if(mode==='wrong'){idx=idx.filter(function(i){return state.wrong[Q[i].id];});
    if(!idx.length){app.innerHTML='<div class="card rise"><h2>错题本是空的 🎉</h2><p>先去刷押题240，错的会自动进这里。</p><div class="row"><a class="btn" href="#/quiz?mode=random">随机刷</a><a class="btn ghost" href="#/home">回首页</a></div></div>';return;}}
  if(mode==='random'||mode==='wrong')idx.sort(function(){return Math.random()-.5;});
  session={list:idx,pos:0,recite:mode==='recite',sel:[],answered:false,correct:null};
  renderQ();
}
function renderQ(){
  var q=Q[session.list[session.pos]];
  var letters='ABCDE';
  var showAns=session.answered||session.recite;
  var opts=q.options.map(function(o,i){
    var cls='opt',mark='';
    if(showAns){
      if(q.answer.indexOf(letters[i])>=0){cls+=' right';mark='<span class="mark">✓</span>';}
      else if(session.sel.indexOf(i)>=0){cls+=' wrong';mark='<span class="mark">✗</span>';}
    }else if(session.sel.indexOf(i)>=0)cls+=' sel';
    return '<button class="'+cls+'" data-i="'+i+'"><span class="letter">'+letters[i]+'</span><span>'+esc(o)+'</span>'+mark+'</button>';
  }).join('');
  var verdict='';
  if(session.answered)verdict='<div class="verdict '+(session.correct?'ok':'bad')+'">'+(session.correct?'✓ 答对了':'✗ 答错了，正确答案 '+esc(q.answer))+'</div>';
  else if(session.recite)verdict='<div class="verdict ok">正确答案：'+esc(q.answer)+'</div>';
  app.innerHTML='<div class="card rise">'+
  '<div class="qmeta"><span class="chip">'+esc(q.group)+'</span><span class="chip plain">'+esc(q.chapter)+'</span>'+
  '<span class="chip'+(q.kind==='multi'?' multi':' plain')+'">'+(q.kind==='multi'?'多选题 · 选全再提交':'单选题')+'</span>'+
  '<span class="qcount">第 '+(session.pos+1)+' / '+session.list.length+' 题</span></div>'+
  '<div class="qprogress"><i style="width:'+((session.pos+1)/session.list.length*100)+'%"></i></div>'+
  '<div class="qtext">'+esc(q.q)+'</div>'+opts+
  (q.kind==='multi'&&!showAns?'<div class="row"><button class="btn" id="submit">提交答案</button></div>':'')+
  verdict+
  (showAns?'<div class="explain">'+esc(q.explain)+'<span class="src">来源：'+esc(q.source)+' · 答案原样未改</span></div>'+
    (q.reason?'<div class="reason"><b>🎯 为什么押这道：</b>'+esc(q.reason)+'</div>':''):'')+
  '<div class="row"><button class="btn ghost" id="prev" '+(session.pos===0?'disabled':'')+'>上一题</button>'+
  '<button class="btn" id="next">'+(session.pos>=session.list.length-1?'刷完了，回首页':'下一题')+'</button>'+
  '<a class="btn ghost" href="#/home">回首页</a></div></div>';
  app.querySelectorAll('.opt').forEach(function(b){b.onclick=function(){
    if(session.answered||session.recite)return;
    var i=+b.getAttribute('data-i');
    if(q.kind==='multi'){var p=session.sel.indexOf(i);if(p>=0)session.sel.splice(p,1);else session.sel.push(i);renderQ();}
    else{session.sel=[i];grade();}
  };});
  var sb=document.getElementById('submit');if(sb)sb.onclick=function(){if(session.sel.length)grade();};
  document.getElementById('prev').onclick=function(){if(session.pos>0){session.pos--;session.sel=[];session.answered=false;session.correct=null;renderQ();window.scrollTo(0,0);}};
  document.getElementById('next').onclick=function(){
    if(session.pos>=session.list.length-1){location.hash='#/home';}
    else{session.pos++;session.sel=[];session.answered=false;session.correct=null;renderQ();window.scrollTo(0,0);}
  };
}
function grade(){
  var q=Q[session.list[session.pos]];var letters='ABCDE';
  var mine=session.sel.map(function(i){return letters[i];}).sort().join('');
  var right=q.answer.split('').sort().join('');
  session.answered=true;
  session.correct=(mine===right);
  state.done[q.id]=1;
  if(session.correct)delete state.wrong[q.id];else state.wrong[q.id]=1;
  save();renderQ();
}
function shortPage(){
  setNav('short');
  app.innerHTML='<section class="hero rise"><span class="hero-watermark" aria-hidden="true">答</span>'+
  '<div class="eyebrow">SHORT ANSWER · 自测</div><h1>简答12题</h1>'+
  '<p>老师录音重点PPT自测原题。先自己在心里答一遍，再展开看答案。</p></section><div style="height:16px"></div>'+
  SHORT.map(function(s,i){return '<details class="fold"><summary>'+(i+1)+'. '+esc(s.q)+'</summary><div class="ans">'+esc(s.a)+'</div></details>';}).join('')+
  '<div class="row"><a class="btn" href="#/quiz?mode=random">去刷押题240</a><a class="btn ghost" href="#/home">回首页</a></div>';
}
function route(){
  var h=location.hash||'#/home';
  if(h.indexOf('#/quiz')===0){var m=/mode=(\w+)/.exec(h);start(m?m[1]:'random');}
  else if(h==='#/short')shortPage();
  else if(h==='#/wrong')start('wrong');
  else home();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
})();
