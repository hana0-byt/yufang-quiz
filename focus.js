// Keep native answer handlers, selection drafts, timers and annotation layers intact.
window.FocusStudy=(()=>{
 const id=['yaoli','pathology','zhenduan','yufang','jineng','language'].indexOf(document.body.dataset.course);
 if(id>=0)try{localStorage.setItem('hub.recent',id)}catch{}
 const back=document.querySelector('.hub-back-link');
 if(back)back.setAttribute('href','../index.html');
 const num=i=>String(i).padStart(2,'0');
 function meter(s){
  const n=s.ids.length,here=s.idx+1;
  const total=Math.min(16,n),pos=Math.floor((here-1)*total/n);
  return `<div class="big-position"><b>${num(here)}</b><span>/ ${n}</span></div><div class="blue-track" aria-hidden="true">${Array.from({length:total},(_,i)=>'<i class="'+(i<=pos?'lit':'')+'"></i>').join('')}</div>`;
 }
 function quiz(app,s,chapter,med=true){
  const card=app.querySelector('.qcard'),top=app.querySelector('.practice-top');
  if(!s||!top||!card)return;
  const wrap=document.createElement('div'),panel=document.createElement('aside'),main=document.createElement('div');
  wrap.className='testroom';panel.className='runpanel';main.className='qbody';
  panel.innerHTML=meter(s);
  const title=top.querySelector('.p-title');
  panel.prepend(title);
  const sheet=top.querySelector('.p-sheet');sheet.textContent='答题卡';sheet.setAttribute('aria-label','答题卡');
  const tools=app.querySelector('.mode-row'),meta=app.querySelector('.p-meta'),bar=app.querySelector('.progress');
  if(bar)bar.remove();
  if(meta)panel.append(meta);
  if(tools)panel.append(tools);
  if(med){
   const ok=s.ids.filter(key=>s.answers[key]?.correct).length;
   const done=s.ids.filter(key=>s.answered[key]).length;
   const info=document.createElement('div');info.className='study-stats';
   if(!s.exam&&!s.study)info.textContent='答对 '+ok+'　答错 '+(done-ok)+'　未答 '+(s.ids.length-done);
   panel.append(info);
   const grid=document.createElement('div');grid.className='number-grid';grid.setAttribute('aria-label','跳转题号');
   grid.innerHTML=s.ids.map((key,i)=>{
    const status=!s.answered[key]?'':s.exam||s.study?'answered':s.answers[key]?.correct?'right':'miss';
    return `<button class="${status}" data-act="jump" data-idx="${i}" aria-current="${i===s.idx}">${i+1}</button>`;
   }).join('');
   panel.append(grid);
  }
  if(!s.exam&&chapter){
   const jump=document.createElement('a');
   jump.className='back-reading';jump.textContent=med?'回看本章':'回看知识点';
   jump.href=med?'#/learn?ch='+chapter:'#/knowledge?ch='+chapter;
   (card.querySelector('.q-tools')||card.querySelector('.q-head')).append(jump);
  }
  for(const el of [...app.children]){
   if(el!==top&&!el.matches('.anno-toolbar,.anno-tools,.annotation-bar,.anno-float,.anno-bar'))main.append(el);
  }
  wrap.append(panel,main);top.after(wrap);
  const hit=panel.querySelector('[aria-current=true]');if(hit)hit.parentElement.scrollTop=hit.offsetTop-hit.parentElement.clientHeight/2;
 }
 function prevention(app,path,state,q){
  if(path==='/exam'&&state.examActive)quiz(app,{...state.examActive,exam:true},null,false);
  if(path==='/practice')quiz(app,state.session,state.session?.bank==='xt'?null:q?.ci,false);
  if(path==='/knowledge'){
   const sec=new URLSearchParams(location.hash.split('?')[1]).get('sec');
   if(sec!==null)requestAnimationFrame(()=>app.querySelectorAll('.know-section')[+sec]?.scrollIntoView({block:'start'}));
   if(state.session)app.insertAdjacentHTML('afterbegin','<a class="resume-flow" href="#/practice">‹ 返回练习 · 第 '+(state.session.idx+1)+' 题</a>');
  }
 }
 function question(q,esc,med){
   if(!q)return '<p>题目不存在，请重新搜索。</p>';
   return '<div class="page-head"><a href="../index.html">‹ 学习站</a><h1>单题练习</h1></div><article class="qcard"><div class="q-stem">'+esc(q.q||q.stem)+'</div><button class="btn primary" data-act="'+(med?'start-one':'single')+'" data-id="'+esc(q.id)+'">开始作答</button></article>';
 }
 return {quiz,meter,prevention,question};
})();
