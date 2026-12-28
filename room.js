// Course UI. Existing course stores own all study and scoring data.
window.StudyRoom = (() => {
  const titles={yaoli:['药理学','PHARMACOLOGY'],pathology:['病理解剖学','PATHOLOGY'],zhenduan:['诊断学','DIAGNOSTICS']};
  const course=document.body.dataset.course;
  const [title,en]=titles[course];
  const num=n=>String(n).padStart(2,'0');
  const percent=(a,b)=>b?Math.round(100*a/b):0;
  const bar=(a,b)=>'<i class="track"><i style="width:'+percent(a,b)+'%"></i></i>';
  const link=(url,label)=>'<a href="#/'+url+'">'+label+'</a>';
  function home({chapters,state,esc,stats,cards,roll,wrong,days,chapter,compares,xxt}) {
    const c=chapters.find(o=>o.i===chapter)||chapters[0];
    const session=state.session,deck=state.recite.session;
    const rec=cards(null),max=Math.max(1,...days.map(d=>d.total));
    let html='<div class="room"><div class="study-main"><div class="r-title"><div><small>'+en+'</small><h1>'+title+'</h1></div>'+link('search','搜索考点　⌕')+'</div>';
    html+='<section class="lesson-cover"><div><small>'+(state.lastChapter?'继续学习':'从这里开始')+'　 /　 CH. '+num(c.i)+'</small><h2>'+esc(c.tab)+'</h2><p>'+esc(c.sub||c.title)+'</p>'+link('learn?ch='+c.i,(state.lastChapter?'继续精讲':'阅读精讲')+'　→')+'</div><div class="books" aria-hidden="true"><i></i><i></i><i></i><b>✳</b></div></section>';
    if(xxt)html+='<a class="xxt-strip" href="#/xuexitong"><span class="xxt-badge">学习通</span><span class="xxt-strip-main"><strong>学习通里的题 <b>'+xxt.total+'</b> 道</strong><small><span class="xxt-strip-meta">'+xxt.sections+' 组作业 / 测试 · </span>已做 '+xxt.done+' / '+xxt.total+' · 正确率 '+(xxt.done?xxt.acc+'%':'—')+'</small></span><span class="xxt-go">去刷题 →</span></a>';
    if(session)html+='<a class="ongoing" href="#/'+(course==='yaoli'?'practice':'quiz')+'"><b>继续答题　'+esc(session.title)+'</b><span>'+(session.idx+1)+' / '+session.ids.length+'　→</span></a>';
    if(deck&&!deck.finished)html+='<a class="ongoing" href="#/recite"><b>继续背诵　'+esc(deck.title)+'</b><span>'+(deck.pos+1)+' / '+deck.ids.length+'　→</span></a>';
    html+='<div class="r-title"><h2>课程目录</h2><select id="course-filter" aria-label="筛选章节"><option value="all">全部章节</option><option value="unread">还没读过</option><option value="unanswered">自测未完成</option><option value="weak">有错题待练</option></select></div><div class="syllabus">';
    chapters.forEach(ch=>{
      const st=stats(ch.i),rs=cards(ch.i),seen=state.visited[ch.i],weak=wrong.includes(ch.i);
      html+='<section class="lesson-row" data-filters="all '+(!seen?'unread ':'')+(st.total>st.done?'unanswered ':'')+(weak?'weak':'')+'"><a href="#/learn?ch='+ch.i+'"><span>'+num(ch.i)+'</span><div><strong>'+esc(ch.tab)+'</strong><p>'+esc(ch.pages||'')+'　·　'+ch.sections.length+' 个考点'+(weak?'　·　有错题':'')+'</p></div></a><div class="r-actions">'+
      (rs.total?'<button data-act="recite-ch" data-ch="'+ch.i+'">背诵　'+rs.known+'/'+rs.total+bar(rs.known,rs.total)+'</button>':'')+
      (st.total?'<button data-act="start-chapter-quiz" data-ch="'+ch.i+'">自测　'+st.done+'/'+st.total+bar(st.done,st.total)+'</button>':'')+
      link('learn?ch='+ch.i,seen?'再读 ↗':'精讲 ↗')+'</div></section>';
    });
    html+='</div><p id="no-chapter" hidden>没有符合条件的章节，换个筛选试试。</p></div>';
    html+='<aside class="study-aside"><div class="widget"><div class="r-title"><h3>学习进度</h3>'+link('report','报告 ↗')+'</div><div class="r-metric"><div class="dial" style="--pct:'+percent(roll.done,roll.total)+'%"><b>'+percent(roll.done,roll.total)+'%</b></div><div><strong>'+roll.done+' / '+roll.total+'</strong><p>课件自测完成量</p></div></div>'+
      '<div class="r-line">已记住的卡片<b>'+rec.known+' / '+rec.total+'</b></div>'+bar(rec.known,rec.total)+
      '<div class="r-line">已读章节<b>'+chapters.filter(x=>state.visited[x.i]).length+' / '+chapters.length+'</b></div>'+bar(chapters.filter(x=>state.visited[x.i]).length,chapters.length)+'</div>';
    html+='<div class="widget fast"><h3>快速复习</h3>'+
      (xxt?link('xuexitong','学习通里的题 <b>'+xxt.total+' 道 ↗</b>'):'')+
      (course==='zhenduan'?'':link('yati','期末押题 <b>专项练习 ↗</b>'))+link('wrong','错题本 <b>'+wrong.length+' 题 ↗</b>')+link('compare','易混对比 <b>'+compares+' 组 ↗</b>')+link('quick','考前速查 <b>重点 ↗</b>')+link('recall','主动回忆 <b>问答 ↗</b>')+'</div>';
    html+='<div class="widget week"><h3>近七天练习量</h3><p>做题数与复习卡片数之和</p><div>'+days.map(d=>'<span title="'+d.key+'"><b>'+d.total+'</b><i style="height:'+(3+56*d.total/max)+'px"></i>'+(d.today?'今天':d.label)+'</span>').join('')+'</div></div></aside></div>';
    return html;
  }

  function learn(app) {
    const cards=[...app.querySelectorAll('.kcard')];
    if(!cards.length)return;
    const list=app.querySelector('.kcard-list');
    const shell=document.createElement('div');
    shell.className='reader';
    list.before(shell);
    const outline=document.createElement('aside');
    outline.innerHTML='<div class="r-title"><h3>本章目录</h3><span>'+cards.length+' 节</span></div>';
    const content=document.createElement('div');
    content.className='paper';
    content.innerHTML='<div class="reader-tools"><span></span><button aria-pressed="false">单节阅读</button><button aria-pressed="false">遮住答案</button></div>';
    shell.append(outline,content);
    content.append(list);
    const [focus,cover]=content.querySelectorAll('button');
    const count=content.querySelector('.reader-tools span');
    const nav=document.createElement('div');
    nav.className='turn-page'; nav.hidden=true;
    nav.innerHTML='<button>← 上一节</button><button>下一节 →</button>';
    content.append(nav);
    let index=Math.max(0,cards.findIndex(x=>x.classList.contains('flash'))),single=false;
    const sectionLinks=cards.map((el,i)=>{
      const button=document.createElement('button');
      button.textContent=num(i+1)+'　'+el.querySelector('h3').textContent;
      button.onclick=()=>select(i,true);
      outline.append(button);
      return button;
    });
    function select(i,scroll){
      index=i;
      count.textContent='考点 '+num(i+1)+' / '+num(cards.length);
      sectionLinks.forEach((b,k)=>{
        b.setAttribute('aria-current',k===i?'true':'false');
        cards[k].hidden=single&&i!==k;
      });
      nav.firstChild.disabled=i===0;
      nav.lastChild.disabled=i===cards.length-1;
      if(scroll)(single?content:cards[i]).scrollIntoView({block:'start'});
    }
    nav.firstChild.onclick=()=>select(index-1,true);
    nav.lastChild.onclick=()=>select(index+1,true);
    focus.onclick=()=>{
      single=!single; nav.hidden=!single;
      focus.setAttribute('aria-pressed',String(single));
      focus.textContent=single?'全文阅读':'单节阅读'; select(index,true);
    };
    const answers=[...list.querySelectorAll('.kitem-d,.kbullets li,.knote')];
    cover.hidden=!answers.length;
    answers.forEach(el=>{
      const btn=document.createElement('button');
      btn.className='uncover';btn.hidden=true;btn.textContent='点按查看答案';
      el.before(btn);btn.onclick=()=>{el.hidden=false;btn.hidden=true;el.classList.add('unmasked')};
    });
    cover.onclick=()=>{
      const hide=cover.getAttribute('aria-pressed')==='false';
      cover.setAttribute('aria-pressed',String(hide));cover.textContent=hide?'显示全部':'遮住答案';
      answers.forEach(el=>{el.hidden=hide;el.previousElementSibling.hidden=!hide;el.classList.remove('unmasked')});
    };
    select(index,false);
    const observer=new IntersectionObserver(entries=>{
      if(!shell.isConnected){observer.disconnect();return}
      if(single)return;
      const active=entries.find(x=>x.isIntersecting);
      if(active)select(cards.indexOf(active.target),false);
    },{rootMargin:'-145px 0px -44% 0px'});
    cards.forEach(x=>observer.observe(x));
    return ()=>observer.disconnect();
  }
  function quiz(app,s){
    if(!s||!app.querySelector('.qcard'))return;
    const wrap=document.createElement('div'),main=document.createElement('div'),aside=document.createElement('aside');
    wrap.className='testroom';aside.className='widget';
    main.append(...app.children);wrap.append(main,aside);app.append(wrap);
    const answered=s.ids.filter(id=>s.answered[id]).length;
    const ok=s.exam||s.study?null:s.ids.filter(id=>s.answers[id]?.correct).length;
    aside.innerHTML='<div class="r-title"><h3>答题卡</h3><b>'+answered+' / '+s.ids.length+'</b></div>'+bar(answered,s.ids.length)+'<p>'+(ok===null?'已答 '+answered:'答对 '+ok+'　答错 '+(answered-ok))+'　未答 '+(s.ids.length-answered)+'</p><div class="number-grid">'+s.ids.map((id,i)=>{
      const status=!s.answered[id]?'':s.exam||s.study?'answered':s.answers[id]?.correct?'right':'miss';
      return '<button class="'+status+'" data-act="jump" data-idx="'+i+'" aria-current="'+(s.idx===i)+'">'+(i+1)+'</button>';
    }).join('')+'</div>';
    const grid=aside.lastChild,target=grid.querySelector('[aria-current=true]');
    if(target)grid.scrollTop=target.offsetTop-grid.clientHeight/2;
  }
  let cleanup;
  function mount(app,path,state){
    if(cleanup)cleanup();cleanup=null;
    if(path==='/home'){
      const filter=app.querySelector('#course-filter');
      if(!filter)return;
      filter.onchange=()=>{
        const rows=[...app.querySelectorAll('.lesson-row')];
        rows.forEach(x=>x.hidden=!x.dataset.filters.split(' ').includes(filter.value));
        app.querySelector('#no-chapter').hidden=rows.some(x=>!x.hidden);
      };
    }
    if(path==='/learn')cleanup=learn(app);
    if(path==='/quiz'||path==='/practice')quiz(app,state.session);
    if(path==='/recite'){
      const front=app.querySelector('.recall-card:has([data-act="recite-reveal"])');
      if(front)front.onclick=e=>{
        if(!e.target.closest('button,a')&&!getSelection().toString())front.querySelector('[data-act="recite-reveal"]').click();
      };
    }
  }
  return {home,mount};
})();
