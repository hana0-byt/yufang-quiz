'use strict';
(()=>{
const I={
 book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
 stack:'M3 7l9-4 9 4-9 4-9-4M3 12l9 4 9-4M3 17l9 4 9-4',
 review:'M4 10a8 8 0 1 1 2 8M4 4v6h6M12 7v5l3 2',
 bars:'M4 20h16M6 16v-5M12 16V4M18 16V8',
 search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
 set:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 close:'M6 6l12 12M6 18L18 6', chev:'M6 9l6 6 6-6', check:'M4 12l5 5L20 6',
 bookmark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
 more:'M5 12h.2m6.7 0h.2m6.7 0h.2',
 note:'M13 4H6q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-7M10 14l1-4 8-8 3 3-8 8-4 1',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 eye:'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 mask:'M2 3l20 18M3 10l-1 2q7 10 15 5M7 7q8-6 15 5l-2 3M10 10q-3 5 4 5',
 card:'M6 7h13q2 0 2 2v10H6zM3 16V5q0-2 2-2h12',
 pulse:'M2 12h5l3-8 4 16 3-8h5',
 pill:'M5 12l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7M8 9l7 7',
 scope:'M6 3H4v5a5 5 0 1 0 10 0V3h-2M9 13v3a5 5 0 0 0 10 0v-4M21 10a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 shield:'M12 2l8 3v6q0 7-8 11Q4 18 4 11V5zM12 8v7m-3.5-3.5h7',
 flask:'M8 3h8M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M7 14h10',
 lang:'M2 6h12M8 3v3M5 9q2 5 7 7M12 6q-2 8-9 12M13 21l4-11 5 11M15 17h5',
 quiz:'M5 3h14v18H5zM9 8h6m-6 5 2 2 4-4',timer:'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0M10 2h4M12 10v4l3 1',
};
function ic(name,size=20,fill=false){return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==='more'?3.4:1.8}" fill="${fill?'currentColor':'none'}"><path d="${I[name]}"/></svg>`}
const courses=[
 ['yaoli','药理学','pill','yaoli-review-v1','课件精讲 · 药物对比 · 押题',197],
 ['pathology','病理解剖学','pulse','patho-review-v1','病理变化 · 病例分析 · 押题',340],
 ['zhenduan','诊断学','scope','zhenduan-review-v1','症状 · 查体 · 临床沟通',119],
 ['yufang','预防医学','shield','yufang-quiz-v2','章节知识点 · 学习通 · 模考',397],
 ['jineng','机能实验学','flask','jineng-quiz-share-v1','多选 · 不定项 · 流程排序',196],
 ['language','日常语言','lang','daily-language-lab-v1','英语 · 日语 · 中文表达',16]
];
const $=s=>document.querySelector(s), read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const vals=x=>Object.values(x||{}), num=x=>String(x).padStart(2,'0');
const pages=[['home','学习','book'],['subjects','课程','stack'],['review','复习','review'],['log','记录','bars']];
document.querySelectorAll('[data-ic]').forEach(e=>e.innerHTML=ic(e.dataset.ic,23));
$('nav').innerHTML=pages.map(([id,label,svg])=>`<a href="#${id}">${ic(svg)}${label}</a>`).join('');
const arrow='<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"><path d="m9 5 7 7-7 7"/></svg>';
const catalogue=window.studyDirectory;
function information([dir,name,icon,key,summary,total],i){
 const st=read(key)||{}, old=i===0&&!read(key)&&read('yaoli-yati-v1');
 const url='./'+dir+'/index.html', chapters=catalogue[i], med=i<3;
 const notes=Object.entries(st.notebook||{}).filter(([key,v])=>/^\d+-\d+$/.test(key)&&v&&(v.text||v.pin));
 const session=i===4?st.examActive||st.session:i===3?st.examActive||st.session:st.session;
 const active=session?.ids?.length>0, deck=st.recite?.session, reciting=deck?.ids?.length&&!deck.finished;
 const records=Object.entries(st.records||{}), general=records.filter(([id])=>i===0?id.startsWith('ppt-'):i!==1||!id.startsWith('yt-'));
 const done= Math.min(total,i===5?vals(st.done).length:general.length);
 const wrong=records.filter(([,r])=>r?.inWrong).length;
 const weak=vals(st.recite?.log).filter(r=>r?.seen&&!r.known).length;
 const extras=old?`旧版押题 ${vals(old.done).length} 题 · 进入课程迁移`:med?`已读 ${vals(st.visited).length}/${chapters.length} 章 · 已背 ${vals(st.recite?.log).filter(r=>r?.known).length} 张${i===2?'':' · 押题 '+(records.length-general.length)+'/'+(i?200:240)}`:
   i===3?`知识点 ${vals(st.knowledge).length}/19 章 · 学习通已做 ${vals(st.xt?.records).length}/93 题`:i===4?`错题 ${wrong} 道 · 模考 ${st.exams?.length||0} 次`:`收藏 ${st.favs?.length||0} 句 · 练习 ${st.records?.length||0} 次`;
 const report=url+['#/report','#/report','#/report','#/stats','#report','#/records'][i];
 const practice=url+(med?'#/quiz':i===3?(st.examActive?'#/exam':active?'#/practice':'#/home'):i===4?(st.examActive?'#exam':'#home'):'#/favorites');
 const review=url+(i===4?'#wrong':i===5?'#/favorites':'#/wrong');
 const first=chapters[(Number(st.lastChapter)||1)-1]||chapters[0];
 return {i,name,icon,summary,total,url,notes,active,reciting,deck,session,practice,review,report,med,first,st,wrong,weak,extras,done,chapters,unit:i===5?'课':'题'};
}
const row=(href,icon,title,sub='',side='')=>`<a class="line" href="${esc(href)}">${icon?ic(icon,22):''}<span><b>${esc(title)}</b>${sub?'<small>'+esc(sub)+'</small>':''}</span>${side?'<em>'+esc(side)+'</em>':''}${arrow}</a>`;
const group=(title,items,more='')=>`<section class="group"><div class="cap"><h2>${title}</h2>${more}</div>${items}</section>`;
function courseList(cs,detail=false){
 return cs.map(c=>row(c.url,c.icon,c.name,detail||c.done||c.st.lastChapter?c.extras:c.summary,detail||c.done?c.done+' / '+c.total+' '+c.unit:'')).join('');
}
function resume(c){
 const {i,name,url,active,session,deck,reciting,first,practice,med,st}=c;
 let title=first.title,sub=first.sub||c.summary, tag=name,href=url+first.url,cta=med?'开始精讲':'进入课程',link=med?practice:url,alt=med?'自测练习':'查看目录';
 if(med){tag+='　/　第 '+(c.chapters.indexOf(first)+1)+' 章';if(st.lastChapter)cta='继续精讲'}
 if(i>2){title=name;tag='最近课程';sub=c.summary;href=url;link=c.report;alt='学习记录'}
 if(reciting&&!active){title=deck.title;tag=name+'　/　背诵';sub=`第 ${deck.round||1} 轮 · 第 ${deck.pos+1} / ${deck.ids.length} 张`;href=url+'#/recite';cta='继续背诵'}
 if(active){title=session.title||'模拟考试';tag=name+'　/　'+(session.exam||st.examActive?'模拟考试':session.study?'背题':'练习');sub=`第 ${(session.idx||0)+1} / ${session.ids.length} 题`;href=practice;cta=i===4?'进入课程':'继续答题';link=med?url+first.url:url;alt=med?'回看精讲':'查看目录'}
 return `<div class="continue"><a class="kicker" href="${url}">${ic(c.icon,20)} ${esc(tag)} ${arrow}</a><h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="buttons"><a class="go" href="${esc(href)}">${cta} ${arrow}</a><a href="${link}">${alt}</a></div></div>`;
}
function notebook(cs){
 let notes=cs.flatMap(c=>c.notes.map(([key,n])=>{
  const [ch,s]=key.split('-').map(Number),title=c.chapters[ch-1]?.points?.[s]?.[0];
  return title?row(c.url+'#/learn?ch='+ch+'&sec='+s,n.pin?'bookmark':'note',title,c.name+' · '+(n.text||'已收藏')):'';
 })).join('');
 return group('书签与笔记',notes||'<p class="muted">在精讲里收藏考点或写下笔记，回到这里就能找到。</p>');
}
const box=$('#content'),input=$('input'),results=$('#results');
let cs,loadingBank=false,searchError=false,limit=30;
function draw(){
 cs=courses.map(information);
 let i=read('hub.recent');
 const now=cs[i]||cs.find(c=>c.active||c.st.lastChapter)||cs[0];
 const page=pages.find(([k])=>location.hash==='#'+k)||pages[0];
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+page[0]?'page':'false'));
 $('h1').textContent=page[0]==='subjects'?'我的课程':page[1];document.title=$('h1').textContent+' · 学习站';
 const reviewing=cs.filter(c=>c.wrong||c.weak||c.active||c.reciting);
 const xtWrong=vals(cs[3].st.xt?.records).filter(r=>r?.inWrong).length;
 const n=cs.reduce((a,c)=>a+c.wrong,xtWrong);
 const hot=cs.filter(c=>c.med).map(c=>row(c.url+'#/recite','card',c.name,c.weak?c.weak+' 张还需巩固':'按章背诵或随机抽卡',c.reciting?'继续':'')).join('');
 let html='';
 if(page[0]==='home'){
  const links=group('快速复习',row('#review','review','错题本','',n?n+' 道':'')+row(now.med?now.url+'#/recite':'#review','card',now.med?now.name+'背诵':'背诵与收藏')+row('#notes','note','书签与笔记'));
  html='<div class="columns"><div>'+resume(now)+links+'</div>'+group('我的课程',courseList(cs),'<a href="#subjects">全部 '+cs.length+arrow+'</a>')+'</div>';
 }else if(page[0]==='subjects'){
  html='<div class="catalog">'+cs.map(c=>`<section>${row(c.url,c.icon,c.name,c.summary)}<div class="short">${(c.med?[['learn','精讲'],['recite','背诵'],['quiz','刷题'],['wrong','错题'],...(c.i<2?[['yati','押题']]:[])]:c.i===3?[['knowledge','知识点'],['xuetong','学习通'],['exam','模考'],['custom','组题']]:c.i===4?[['home','章节'],['exam','模考'],['report','报告']]:[['en','英语'],['jp','日语'],['zh','中文表达']]).map(([route,label])=>'<a href="'+c.url+'#'+(c.i===4?'':'/')+route+'">'+label+'</a>').join('')}</div></section>`).join('')+'</div>';
 }else if(page[0]==='review'){
  const rr=cs.filter(c=>c.i!==5).map(c=>row(c.review,c.icon,c.name,'',c.wrong+' 道')).join('');
  html='<div class="columns"><div>'+group('错题本',rr+row(cs[3].url+'#/xuetong','stack','学习通专项','独立题库与错题记录',xtWrong+' 道'))+'</div><div>'+group('背诵与收藏',hot+row(cs[3].url+'#/knowledge','book','预防医学知识点')+row(cs[5].url+'#/favorites','lang','语言收藏'))+notebook(cs)+'</div></div>';
 }else{
  html='<div class="columns">'+group('分科学习报告',cs.map(c=>row(c.report,c.icon,c.name,c.extras,c.done+' / '+c.total+' '+c.unit)).join(''))+'<div>'+(reviewing.length?group('接着学',reviewing.map(c=>row(c.active?c.practice:c.reciting?c.url+'#/recite':c.wrong?c.review:c.url+'#/recite',c.icon,c.name,c.active?c.session.title||'模拟考试':c.reciting?'继续背诵':c.wrong+' 道错题 · '+c.weak+' 张待背')).join('')):'')+notebook(cs)+'</div></div>';
 }
 if(location.hash==='#notes'){$('h1').textContent='我的笔记';html=notebook(cs)}
 box.innerHTML=html;search();
 if(location.hash==='#how'){$('#how').open=true;$('#how').scrollIntoView()}
}
function search(){
 const q=input.value.trim().toLowerCase();box.hidden=!!q;results.hidden=!q;
 if(!q){results.replaceChildren();return}
 if(!window.studyQuestions&&!loadingBank){
  loadingBank=true;
  const script=document.createElement('script');script.src='./questions.js?v=2.0.0';
  script.onload=search;script.onerror=()=>{searchError=true;search()};document.head.append(script);
 }
 const hits=[];
 for(const c of cs){
  if((c.name+c.summary).includes(q)) hits.push(row(c.url,c.icon,c.name,c.summary));
  for(const ch of c.chapters){
   if([ch.title,ch.sub,ch.tab,ch.pages].join(' ').toLowerCase().includes(q))hits.push(row(c.url+ch.url,'book',ch.title,c.name));
   ch.points?.forEach(([title,tags],i)=>{
    if(![title,tags].join(' ').toLowerCase().includes(q))return;
    let href=c.url+ch.url;
    if(c.med||c.i===3)href+='&sec='+i;
    if(c.i===5)href=href.slice(0,-1)+i;
    hits.push(row(href,'list',title,c.name+' · '+ch.title));
   });
  }
  for(const [k,n] of c.notes)if(String(n.text).toLowerCase().includes(q))hits.push(row(c.url+'#/learn?ch='+k.replace('-','&sec='),'note',n.text,c.name+' · 笔记'));
 }
 const qs=(window.studyQuestions||[]).filter(([i,id,stem,tag])=>stem.toLowerCase().includes(q));
 const match=qs.slice(0,limit).map(([i,id,stem,tag])=>{
   const url=cs[i].url+(i===5?'#/lesson/'+id:i===4?'#question-'+id:'#/question?id='+encodeURIComponent(id));
   return row(url,'quiz',stem,cs[i].name+' · '+tag);
 }).join('');
 results.innerHTML=hits.join('')+(qs.length?group('相关题目 · '+qs.length,match):'')+
  (searchError?'<p>题目索引未加载，请刷新重试。</p>':!window.studyQuestions?'<p>正在查找题目…</p>':!qs.length&&!hits.length?'<p>没有找到匹配项。试试“心肌梗死”或“抗菌”。</p>':'');
 if(qs.length>limit){
  const more=document.createElement('button');more.textContent='再看 '+Math.min(30,qs.length-limit)+' 题';
  more.onclick=()=>{limit+=30;search()};results.append(more);
 }
}
input.oninput=()=>{limit=30;search()};
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target.closest('textarea,input:not([type=search])'))return;
 if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input.focus()}
 else if(e.key==='Escape'){input.value='';search();input.blur()}
 else if(e.key==='Enter'&&document.activeElement===input)results.querySelector('a')?.click();
});
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;
 const c=cs.find(c=>a.pathname===new URL(c.url,location.href).pathname);
 if(c)try{localStorage.setItem('hub.recent',c.i)}catch{}
 if(a.closest('nav,.brand')){input.value='';search();window.scrollTo(0,0)}
});
window.addEventListener('hashchange',()=>{input.value='';draw();if(location.hash!=='#how')window.scrollTo(0,0)});
['pageshow','storage','focus'].forEach(e=>window.addEventListener(e,draw));
draw();
})();
