// Course UI. Existing course stores own all study and scoring data.
window.StudyRoom = (() => {
  const titles={yaoli:['药理学','PHARMACOLOGY'],pathology:['病理解剖学','PATHOLOGY'],zhenduan:['诊断学','DIAGNOSTICS']};
  const course=document.body.dataset.course;
  const [title]=titles[course];
  const num=n=>String(n).padStart(2,'0');
  const percent=(a,b)=>b?Math.round(100*a/b):0;
  const bar=(a,b)=>'<i class="track"><i style="width:'+percent(a,b)+'%"></i></i>';
  const link=(url,label)=>'<a href="#/'+url+'">'+label+'</a>';
  function home({chapters,state,esc,stats,cards,roll,wrong,days,chapter,compares}) {
    const c=chapters.find(o=>o.i===chapter)||chapters[0];
    const session=state.session,deck=state.recite.session;
    const rec=cards(null),max=Math.max(1,...days.map(d=>d.total));
    let html='<div class="room"><div class="study-main"><div class="r-title"><div><h1>'+title+'</h1></div>'+link('search','搜索考点')+'</div>';
    html+='<section class="lesson-cover"><div><small>'+(state.lastChapter?'继续学习':'从这里开始')+'　 ·　章节 '+num(c.i)+'</small><h2>'+esc(c.tab)+'</h2><p>'+esc(c.sub||c.title)+'</p>'+link('learn?ch='+c.i,(state.lastChapter?'继续精讲':'阅读精讲')+'　›')+'</div></section>';
    const pool = Object.values(state.records || {}).filter(Boolean);
    const consolidating = pool.filter(r=>r.inWrong && r.streak>=1).length;
    const mastered = pool.filter(r=>r.mastered).length;
    html+='<div class="home-tools">'+link('recite','开始背诵')+
      (session?'<button type="button" data-act="resume">继续上次答题</button>':'<button type="button" data-act="start-all">全部随机自测</button>')+
      link('compare','对比速记')+link('quick','考前速查')+
      (course==='zhenduan'?'':link('yati',course==='yaoli'?'药理押题专区':'病理押题专区'))+'</div>';
    if(session)html+='<a class="ongoing" href="#/quiz"><b>继续答题　'+esc(session.title)+'</b><span>'+(session.study?'背题 · ':'')+(session.idx+1)+' / '+session.ids.length+'　→</span></a>';
    if(deck&&!deck.finished)html+='<a class="ongoing" href="#/recite"><b>继续背诵　'+esc(deck.title)+'</b><span>'+'第 '+(deck.round||1)+' 轮 · '+(deck.pos+1)+' / '+deck.ids.length+'　→</span></a>';
    html+='<div class="r-title"><h2>课程目录</h2><select id="course-filter" aria-label="筛选章节"><option value="all">全部章节</option><option value="unread">还没读过</option><option value="unanswered">自测未完成</option><option value="weak">有错题待练</option></select></div><div class="syllabus">';
    chapters.forEach(ch=>{
      const st=stats(ch.i),rs=cards(ch.i),seen=state.visited[ch.i],weak=wrong.includes(ch.i);
      html+='<section class="lesson-row" data-filters="all '+(!seen?'unread ':'')+(st.total>st.done?'unanswered ':'')+(weak?'weak':'')+'"><a href="#/learn?ch='+ch.i+'"><span>'+num(ch.i)+'</span><div><strong>'+esc(ch.title)+'</strong><p>'+esc(ch.sub||'')+'</p><p>'+esc(ch.pages||'')+(seen?' · 已看过':'')+(st.done?' · 正确率 '+st.acc+'%':'')+'　·　'+ch.sections.length+' 个考点'+(weak?'　·　有错题':'')+'</p></div></a><div class="r-actions">'+
      (rs.total?'<button data-act="recite-ch" data-ch="'+ch.i+'">背诵　'+rs.known+'/'+rs.total+bar(rs.known,rs.total)+'</button>':'')+
      (st.total?'<button data-act="start-chapter-quiz" data-ch="'+ch.i+'">自测　'+st.done+'/'+st.total+bar(st.done,st.total)+'</button>':'')+
      (st.total?'<button type="button" class="study-shortcut" data-act="start-chapter-study" data-ch="'+ch.i+'">背选择题</button>':'')+
      link('learn?ch='+ch.i,seen?'再读':'精讲')+'</div></section>';
    });
    html+='</div><p id="no-chapter" hidden>没有符合条件的章节，换个筛选试试。</p></div>';
    html+='<aside class="study-aside"><div class="widget"><div class="r-title"><h3>学习进度</h3>'+link('report','报告')+'</div><div class="r-metric"><div class="dial" style="--pct:'+percent(roll.done,roll.total)+'%"><b>'+percent(roll.done,roll.total)+'%</b></div><div><strong>'+roll.done+' / '+roll.total+'</strong><p>自测完成量</p></div></div>'+
      '<div class="r-line">今日练习<b>'+days.at(-1).total+' 次</b></div>'+
      '<div class="r-line">自测做对 / 正确率<b>'+roll.good+' / '+(roll.done?roll.acc+'%':'—')+'</b></div>'+
      '<div class="r-line">未做自测<b>'+(roll.total-roll.done)+'</b></div>'+
      '<div class="r-line">错题 / 待巩固 / 已掌握<b>'+(wrong.length-consolidating)+' / '+consolidating+' / '+mastered+'</b></div>'+
      '<p>错题连续答对 2 次后移出</p>'+
      '<div class="r-line">已记住的卡片<b>'+rec.known+' / '+rec.total+'</b></div>'+bar(rec.known,rec.total)+
      '<div class="r-line">已读章节<b>'+chapters.filter(x=>state.visited[x.i]).length+' / '+chapters.length+'</b></div>'+bar(chapters.filter(x=>state.visited[x.i]).length,chapters.length)+'</div>';
    html+='<div class="widget fast"><h3>快速复习</h3>'+
      (course==='zhenduan'?'':link('yati','期末押题 <b>专项练习</b>'))+link('wrong','错题本 <b>'+wrong.length+' 题</b>')+link('compare','易混对比 <b>'+compares+' 组</b>')+link('quick','考前速查 <b>重点</b>')+link('recall','主动回忆 <b>问答</b>')+'</div>';
    html+='<div class="widget week"><h3>近七天练习量</h3><p>做题数与复习卡片数之和</p><div>'+days.map(d=>'<span title="'+d.key+'"><b>'+d.total+'</b><i style="height:'+(3+56*d.total/max)+'px"></i>'+(d.today?'今天':d.label)+'</span>').join('')+'</div></div></aside></div>';
    return html;
  }

  function cleanBook(raw){
    const book={};
    for(const [k,v] of Object.entries(raw||{})){
      if(!/^\d{1,3}-\d{1,3}$/.test(k)||!v)continue;
      const text=typeof v.text==='string'?v.text:'';
      if(text||v.pin)book[k]={text,pin:v.pin===true};
    }
    return book;
  }
  function learn(app,state,api){
    const cards=[...app.querySelectorAll('.kcard-list .kcard')];if(!cards.length)return;
    const ci=state.lastChapter,list=app.querySelector('.kcard-list'),head=app.querySelector('.learn-head'),tabs=app.querySelector('.ch-tabs'),actions=head.querySelector('.learn-actions');
    const shell=document.createElement('div'),outline=document.createElement('aside'),paper=document.createElement('div'),extra=document.createElement('aside');
    shell.className='reader';outline.className='outline';paper.className='paper';extra.className='helper';
    outline.innerHTML='<div class="r-title"><b>章节目录</b><button class="outline-hide">完成</button></div>';
    const parts=document.createElement('div');parts.className='parts';outline.append(tabs);
    tabs.querySelector('.on')?.after(parts);
    if(!parts.isConnected&&!parts.parentNode)outline.append(parts);
    const bar=document.createElement('div');bar.className='reader-tools';
    bar.innerHTML='<button class="outline-show">目录</button><span></span><button aria-pressed="false">全文阅读</button><button aria-pressed="false">遮住答案</button>';
    const [open,focus,cover]=bar.querySelectorAll('button'),count=bar.querySelector('span');
    const close=outline.querySelector('button');
    const shade=document.createElement('div');shade.className='outline-mask';shade.hidden=true;
    function showDir(show){
      outline.classList.toggle('opened',show);shade.hidden=!show;document.body.classList.toggle('reading-menu',show);
      open.setAttribute('aria-expanded',String(show));if(show)close.focus();else open.focus({preventScroll:true});
    }
    open.onclick=()=>showDir(true);close.onclick=shade.onclick=()=>showDir(false);
    const keydown=e=>{if(e.key==='Escape'&&!shade.hidden)showDir(false)};
    document.addEventListener('keydown',keydown);
    const nav=document.createElement('div');nav.className='turn-page';
    nav.innerHTML='<button>‹ 上一节</button><button>下一节 ›</button>';
    const note=document.createElement('div');note.className='notetools';
    note.innerHTML='<div><button type="button" class="pin">收藏本节</button><button class="write">写笔记</button><a href="../index.html#notes">全部笔记</a></div><div class="editor" hidden><textarea rows="4" aria-label="本节笔记" placeholder="用自己的话记一次…"></textarea><small aria-live="polite"></small></div>';
    const [pin,write]=note.querySelectorAll('button'),editor=note.querySelector('.editor'),input=note.querySelector('textarea'),msg=note.querySelector('small');
    const traps=app.querySelector('.trap-box'),foot=app.querySelector('.chapter-foot-nav');
    const intro=head.querySelector('p');
    if(intro){
      const d=document.createElement('details');d.className='intro';d.innerHTML='<summary>本章导读</summary>';d.append(intro);head.append(d);
    }
    const button=actions.querySelector('[data-act=start-chapter-quiz]'),study=actions.querySelector('[data-act=start-chapter-study]'),deck=actions.querySelector('[data-act=recite-ch]');
    if(!api.stats(ci).total){button?.remove();study?.remove()}
    const learnPart=document.createElement('button');learnPart.className='btn';learnPart.textContent='背这一节';actions.prepend(learnPart);
    if(state.session)actions.insertAdjacentHTML('afterbegin','<a class="btn primary" href="#/quiz">返回练习 · 第 '+(state.session.idx+1)+' 题</a>');
    if(state.recite.session&&!state.recite.session.finished)actions.insertAdjacentHTML('afterbegin','<a class="btn" href="#/recite">返回背诵</a>');
    if(deck&&!api.reciteStats(ci).total)deck.remove();
    extra.innerHTML='<h3>本章练习</h3>';extra.append(actions);
    const more=document.createElement('div');more.className='readlinks';
    more.innerHTML=link('compare','对比速记')+link('recall','主动回忆')+link('quick','考前速查')+link('wrong','错题本');
    extra.append(more);
    paper.append(head,bar,list,note,nav);
    if(traps)paper.append(traps);if(foot)paper.append(foot);
    const dock=document.createElement('div');dock.className='study-dock';
    dock.innerHTML='<button class="dir">目录</button><button class="cards">背这一节</button><button class="start">本章自测</button>';
    dock.firstChild.onclick=open.onclick;
    dock.children[1].onclick=()=>learnPart.click();
    dock.lastChild.textContent=state.session?'返回练习':api.stats(ci).total?'本章自测':'背诵本章';
    dock.lastChild.onclick=()=>{if(state.session)location.hash='#/quiz';else (api.stats(ci).total?button:deck)?.click()};
    shell.append(shade,outline,paper,extra);app.replaceChildren(shell,dock);
    const hit=cards.findIndex(x=>x.classList.contains('flash'));
    let index=hit>=0?hit:Math.min(cards.length-1,Math.max(0,Number(state.readAt?.[ci])||0)),single=true;
    const links=cards.map((el,i)=>{
      const b=document.createElement('button');b.textContent=el.querySelector('h3').textContent;b.onclick=()=>{if(!shade.hidden)showDir(false);select(i,true)};parts.append(b);return b;
    });
    const ref=()=>ci+'-'+index;
    function syncNote(){
      const n=state.notebook[ref()]||{};
      pin.textContent=n.pin?'已收藏':'收藏本节';pin.setAttribute('aria-pressed',String(!!n.pin));input.value=n.text||'';
      msg.textContent='';editor.hidden=!n.text;write.textContent=editor.hidden?'写笔记':'收起笔记';
    }
    function update(pinIt){
      const k=ref(),n=state.notebook[k]||{pin:false};if(pinIt)n.pin=!n.pin;
      n.text=input.value;
      if(n.text||n.pin)state.notebook[k]=n;else delete state.notebook[k];
      if(pinIt){pin.textContent=n.pin?'已收藏':'收藏本节';pin.setAttribute('aria-pressed',String(n.pin))}
      if(!api.save()){editor.hidden=false;msg.textContent='当前浏览器无法保存，请先复制笔记';return}
      msg.textContent='已保存在本机';
    }
    pin.onclick=()=>update(true);input.oninput=()=>update(false);
    write.onclick=()=>{editor.hidden=!editor.hidden;write.textContent=editor.hidden?'写笔记':'收起笔记';if(!editor.hidden)input.focus()};
    function select(i,scroll){
      if(i<0||i>=cards.length)return;
      index=i;count.textContent='考点 '+num(i+1)+' / '+num(cards.length);
      links.forEach((b,k)=>{b.setAttribute('aria-current',String(k===i));cards[k].hidden=single&&k!==i});
      nav.firstChild.disabled=i===0;nav.lastChild.disabled=i===cards.length-1;
      const ids=api.recite.filter(x=>x.key.startsWith('k'+ci+'-'+i+'-')||x.key==='b'+ci+'-'+i).map(x=>x.key);
      learnPart.hidden=!ids.length;dock.children[1].textContent=ids.length?'背这一节':'背诵本章';
      learnPart.onclick=()=>ids.length?api.startRecite(ids,links[i].textContent,{ch:ci}):deck?.click();
      if(!ids.length)dock.children[1].onclick=()=>deck?.click();else dock.children[1].onclick=()=>learnPart.click();
      syncNote();if(state.readAt[ci]!==i){state.readAt[ci]=i;api.save()}
      if(scroll)cards[i].scrollIntoView({block:'start'});
      if(scroll&&location.hash.includes('sec='))history.replaceState(null,'','#/learn?ch='+ci+'&sec='+i);
    }
    nav.firstChild.onclick=()=>select(index-1,true);nav.lastChild.onclick=()=>select(index+1,true);
    focus.onclick=()=>{single=!single;nav.hidden=!single;focus.setAttribute('aria-pressed',String(!single));focus.textContent=single?'全文阅读':'单节阅读';select(index,true)};
    const answers=[...list.querySelectorAll('.kitem-d,.kbullets li,.knote')];
    cover.hidden=!answers.length;
    answers.forEach(el=>{
      const btn=document.createElement('button');
      btn.className='uncover';btn.hidden=true;btn.textContent='点按查看答案';
      el.before(btn);btn.onclick=()=>{el.hidden=false;btn.hidden=true};
    });
    cover.onclick=()=>{
      const hide=cover.getAttribute('aria-pressed')==='false';
      cover.setAttribute('aria-pressed',String(hide));cover.textContent=hide?'显示全部':'遮住答案';
      answers.forEach(el=>{el.hidden=hide;el.previousElementSibling.hidden=!hide});
    };
    select(index,false);outline.scrollTop=Math.max(0,parts.offsetTop-160);
    const observer=new IntersectionObserver(entries=>{
      if(!shell.isConnected||single||document.activeElement===input)return;
      const active=entries.find(x=>x.isIntersecting);
      if(active&&cards.indexOf(active.target)!==index)select(cards.indexOf(active.target),false);
    },{rootMargin:'-145px 0px -44% 0px'});
    cards.forEach(x=>observer.observe(x));
    return ()=>{observer.disconnect();document.body.classList.remove('reading-menu');document.removeEventListener('keydown',keydown)};
  }
  let cleanup;
  function mount(app,path,state,api){
    if(cleanup)cleanup();cleanup=null;
    if(path==='/home'){
      const filter=app.querySelector('#course-filter');if(!filter)return;
      filter.onchange=()=>{
        const rows=[...app.querySelectorAll('.lesson-row')];
        rows.forEach(x=>x.hidden=!x.dataset.filters.split(' ').includes(filter.value));
        app.querySelector('#no-chapter').hidden=rows.some(x=>!x.hidden);
      };
    }
    if(path==='/learn')cleanup=learn(app,state,api);
    if(path==='/quiz')window.FocusStudy.quiz(app,state.session,api.question?.ch);
    if(path==='/recite'){
      const front=app.querySelector('.recall-card'),s=state.recite.session;
      const reveal=front?.querySelector('[data-act=recite-reveal]');
      if(reveal)front.onclick=e=>{if(!e.target.closest('button,a')&&!getSelection().toString())reveal.click()};
      if(s){
        const card=api.recite.find(x=>x.key===s.ids[s.pos]),ci=s.ch||card?.ch;
        const sec=card?.key.match(/^[bk]\d+-(\d+)/);
        if(ci)app.insertAdjacentHTML('beforeend','<div class="readlinks">'+link('learn?ch='+ci+(sec?'&sec='+sec[1]:''),'回看本章')+(state.session?link('quiz','返回练习'):api.stats(ci).total?'<button data-act="start-chapter-quiz" data-ch="'+ci+'">自测本章</button>':'')+'</div>');
      }
    }
    if(path==='/summary')app.insertAdjacentHTML('beforeend','<div class="readlinks">'+link('wrong','错题本')+link('report','学习报告')+link('recite','背诵')+'</div>');
  }
  return {home,mount,cleanBook};
})();
