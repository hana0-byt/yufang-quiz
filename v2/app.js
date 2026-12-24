'use strict';
(() => {
const library=catalogue(window.studyMaterial), {list:courses,questions:Q,cards:C}=library;
const root=document.querySelector('#app'),sheet=document.querySelector('#sheet'),notice=document.querySelector('#notice');
const KEY='study-preview-v2.04', enc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
const num=i=>String(i).padStart(2,'0'), sum=xs=>xs.reduce((x,y)=>x+y,0),pct=(a,b)=>b?Math.round(100*a/b):0;
let S, volatile=false;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){volatile=true}
if(!S?.runs) S=initial(library);
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){volatile=true}}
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
function btn(act,html,cls='',attrs=''){return `<button type="button" data-do="${enc(act)}" class="${cls}" ${attrs}>${html}</button>`}
const ib=(act,name,label,on=false)=>btn(act,ic(name,21,on),'ib'+(on?' blue':''),`aria-label="${label}" title="${label}"`);
const sep='<span class="sep">·</span>', h2=(title,meta='')=>`<div class="between"><h2>${enc(title)}</h2>${meta}</div>`;
const row=(act,label,sub='',right='',icon='')=>btn(act,`${icon?ic(icon,21):''}<span class="grow"><b>${enc(label)}</b>${sub?`<small>${enc(sub)}</small>`:''}</span><span class="meta">${right}</span>`,'row');
const today=()=>new Date().toLocaleDateString('sv-SE');
const progress=(n,total)=>`<span class="bar"><i style="width:${pct(n,total)}%"></i></span>`;
const onoff=(key,label)=>btn('setting:'+key,'<span class="grow">'+label+'</span><span aria-hidden="true" class="switch '+(S[key]?'on':'')+'"></span>','row','role="switch" aria-checked="'+!!S[key]+'"');
let hideTimer;
function toast(t){clearTimeout(hideTimer);notice.textContent=t;notice.className='show';hideTimer=setTimeout(()=>notice.className='',2100)}
function modal(label,html){
 sheet.innerHTML=`<header class="between"><h2 id="sheet-title">${enc(label)}</h2>${ib('close','close','关闭')}</header><section>${html}</section>`;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
}
const query=new URLSearchParams(location.search);
let mode=query.get('v')?.toLowerCase()==='b'?'b':'a',page='home',params=[],historyStack=[],shown=new Set(),filter='',cardOpen=false,returnTo='';
function getRun(){return S.runs[mode]}
function getDeck(){return S.decks[mode]}
const chapter=(ci,ch)=>courses[ci].chapters.find(h=>h.i===+ch);
const wrong=()=>Object.keys(S.records).filter(k=>S.records[k].wrong&&Q.has(k));
const isA=()=>mode==='a';
const sectionName=(ci,h,s)=>ci===0&&h.i===6&&s===0?'动脉粥样硬化':h.sections[s].title;
function nav(p,para=[],remember=true){
 if(remember&&page!==p)historyStack.push([page,params,scrollY]);
 page=p;params=para;filter='';shown.clear();cardOpen=false;paint(true);
}
function back(){if(!historyStack.length){nav('home',[],false);return}
 const [p,par,y]=historyStack.pop();nav(p,par,false);scrollTo(0,y)}
function read(ci,ch,s=0){
 const h=chapter(ci,ch);if(!h?.sections.length)return nav('subject',[ci]);
 if(page!=='read')returnTo=(page==='quiz'||page==='home'&&mode==='b')?'resume':page==='cards'?'resume-card':'';
 S.read=[+ci,+ch,+s];S.readAt[ci]=S.read;
 if(!S.pages[ci+'/'+ch])S.pages[ci+'/'+ch]=[];
 if(!S.pages[ci+'/'+ch].includes(+s))S.pages[ci+'/'+ch].push(+s);
 nav('read',S.read);
}
function launch(ids,label,kind='quiz',replace=false){
 if(!ids?.length)return toast('没有可练习的题目');
 const old=getRun();
 if(!replace&&old&&!old.finished&&old.mode!=='study'&&(Object.keys(old.picks).length||old.mode==='exam')){
   pending=()=>launch(ids,label,kind,true);
   return modal('切换练习？','<p>会替换本轮的答题位置，已提交的练习记录会保留。未交卷的模拟考试不计分。</p><div class="buttons">'+btn('close','继续保留','outline')+btn('accept','切换练习','primary')+'</div>');
 }
 S.runs[mode]=newRun(ids,label,kind);
 nav('quiz');
}
function deck(ids,title){
 if(!ids?.length)return toast('没有待背卡片');
 const current=getDeck();
 if(current&&current.i>0&&current.i<current.ids.length&&title===current.title&&current.ids.join('|')===ids.join('|'))return nav('cards');
 S.decks[mode]={ids:[...ids],i:0,title,again:[]};nav('cards');
}
function home(){returnTo='';historyStack=[];nav('home',[],false)}
function switchMode(v){if(mode===v)return home();mode=v;query.set('v',v);try{history.replaceState(null,'','?'+query)}catch(e){}home()}
const modes=()=>`<div class="modes" aria-label="切换预览方案">${['a','b'].map((k,i)=>btn('mode:'+k,i?'B 专练':'A 笔记',k===mode?'active':'',`aria-pressed="${k===mode}"`)).join('')}</div>`;
function topNav(){
 const selected=['subject','collection','subjects'].includes(page)?1:page==='review'||page==='cards'?2:page==='report'?3:0;
 const tabs=[['home','book',isA()?'笔记':'专练'],['subjects','stack','课程'],['review','review','复习'],['report','bars','记录']];
 return `<header class="mast"><div class="top">
   ${btn('home','<span class="mark"></span><strong>学习站</strong>','brand')}
   <nav aria-label="主菜单">${tabs.map(([a,i,t],k)=>btn(a,ic(i)+t,selected===k?'sel':'')).join('')}</nav>
   <div class="tools">${modes()}${ib('search','search','全站搜索')}${ib('settings','set','学习设置')}</div>
 </div></header>`;
}
function trail(ci,detail=''){
 return `<div class="trail">${btn('subject:'+ci,enc(courses[ci].name)+ic('chev',16),'link')}${detail?'<span>/</span>'+enc(detail):''}</div>`;
}
function startTitle(title,sub=''){
 return `<div class="intro">${btn('back','返回','link')}<h1>${enc(title)}</h1>${sub?'<p>'+enc(sub)+'</p>':''}</div>`;
}


function chapterIndex(ci,ch,s){
 const c=courses[ci];return `<div class="outline-title">${btn('subjects',ic(c.icon,23)+c.name+ic('chev',16),'choose')}</div>
 <div class="sidelabel">章节目录</div>${c.chapters.map(h=>`<div class="indexItem ${h.i===ch?'current':''}">${btn('read:'+ci+':'+h.i+':0',`<span>${num(h.i)}</span><b>${enc(h.tab)}</b>${h.i===ch?ic('chev',16):''}`,'chapter')}
 ${h.i===ch?h.sections.map((o,i)=>btn('read:'+ci+':'+h.i+':'+i,enc(sectionName(ci,h,i)),s===i?'sub active':'sub')).join(''):''}</div>`).join('')}`;
}
function markUp(t,focus){
 const text=enc(t);if(!focus)return text;
 return text.replace(/泡沫细胞|最早期病变|纤维帽|脂质核心|胆固醇结晶|斑块破裂|左前降支|腹主动脉最重/g,s=>'<mark>'+s+'</mark>');
}
function reading(ci,ch,sec){
 const c=courses[ci],h=chapter(ci,ch),s=h.sections[sec],key=[ci,ch,sec].join('/'),isHeart=ci===0&&ch===6&&sec===0;
 const heading=sectionName(ci,h,sec),rows=s.items||s.bullets?.map(t=>({d:t}))||[],hasQ=h.ids.length;
 const canNext=sec<h.sections.length-1||c.chapters[ch]?.sections.length;
 const sub=s.tag||h.pages||'';
 const returnBtn=returnTo?btn(returnTo,returnTo==='resume'?'返回练习':'返回背诵','primary'):'';
 const info=`<div class="subline">${isHeart?'基本病变'+sep:''}${sub?enc(sub)+sep:''}共 ${rows.length} 项</div>`;
 const bar=`<div class="actionline">${btn('index',ic('list',18)+'目录','small mobileIndex')}
 ${btn('mask',ic(S.mask?'mask':'eye',18)+(S.mask?'显示全部':'遮住答案'),S.mask?'small soft':'small')}
 ${btn('note',ic('note',18)+(S.notes[key]?'查看笔记':'记笔记'),'small')}
 ${ib('mark','bookmark',S.marks.includes(key)?'取消书签':'添加书签',S.marks.includes(key))}</div>`;
 const count=`<div class="between"><b class="quiet">本章进度</b><span class="blue">${sec+1} / ${h.sections.length} 节</span></div>${progress(sec+1,h.sections.length)}`;
 const shortcuts=`<div class="quicklist">${btn('section-deck',ic('card')+'背本节要点','quick')+
 (hasQ?btn('test:'+ci+':'+ch,ic('quiz')+'本章自测 <small>'+h.ids.length+'</small>','quick')+btn('study:'+ci+':'+ch,ic('eye')+'背选择题','quick'):'')+
 btn('random:'+ci,ic('stack')+'全部随机自测','quick')+btn('review',ic('review')+'错题本 <small>'+wrong().length+'</small>','quick')
 + (c.comparisons?btn('collection:'+ci+':compare',ic('list')+'易混对比','quick'):'')
 + (c.yati?btn('collection:'+ci+':yati',ic('note')+'期末押题','quick'):'')}</div>`;
 return `<div class="reading">
 <aside class="directory">${chapterIndex(ci,ch,sec)}</aside>
 <article class="paper">
  <div class="between">${trail(ci,'第 '+ch+' 章 · '+h.tab)}${btn('practice-tools',ic('more'),'ib mobileTools','aria-label="练习与背诵"')}</div>
  <h1>${enc(heading)}</h1>${info}${bar}
  <div class="paperBody">
  ${sec===0&&h.intro&&ci===5?'<p>'+enc(h.intro)+'</p>':''}
  ${s.lead?'<p>'+enc(s.lead)+'</p>':''}
  ${rows.map((item,i)=>`<section class="concept ${isHeart&&i<4?'step':''}">
   ${item.t?`<h2>${isHeart&&i<4?'<span class="order">'+(i+1)+'</span>':''}${enc(item.t)}</h2>`:''}
   ${S.mask&&!shown.has(i)?btn('reveal:'+i,'点按查看要点','reveal'):`<p>${markUp(item.d,isHeart)}</p>`}
   </section>`).join('')}
   ${s.note?`<blockquote>${enc(s.note)}</blockquote>`:''}
   ${s.speaker?`<details><summary>课堂讲解</summary><p>${enc(s.speaker)}</p><small>${enc(s.source)}</small></details>`:''}
   ${h.traps?.length?`<details><summary>本章易错点</summary>${h.traps.map(t=>'<p>'+enc(t)+'</p>').join('')}</details>`:''}
   ${S.notes[key]?`<blockquote>我的笔记<br>${enc(S.notes[key])}</blockquote>`:''}
   <div class="buttons pager">${sec?btn('read:'+ci+':'+ch+':'+(sec-1),'上一节','link'):''}
   ${btn('subject:'+ci,'章节目录','link')}</div>
  </div>
  <div class="studybar">${btn('section-deck',ic('card')+'背要点','outline')}${returnBtn||(hasQ?btn('section-quiz','随堂自测','primary'):btn('subject:'+ci,'返回课程','primary'))}${canNext?btn('next-section','下一节','soft'):''}</div>
 </article>
 <aside class="helper">${count}${shortcuts}
 <div class="footnote">示例进度 · 仅保存在此设备</div></aside>
 </div>`;
}
function subjects(){
 return `<div class="standard">${h2('我的课程',btn('search',ic('search',17)+'搜索考点','small'))}<div class="subjectRows">${courses.map((c,i)=>{
 const ids=c.banks[0],done=ids.filter(id=>S.records[id]).length;
 return row('subject:'+i,c.name,(i===5?'16 课 · 7 类表达训练':c.chapters.length+' 章 · '+ids.length+' 道自测')+(c.yati?' · 含押题':''),done+' / '+ids.length+progress(done,ids.length),c.icon);
 }).join('')}</div>${resumeList()}</div>`;
}
function resumeList(){
 const run=getRun(),d=getDeck(),[ci,ch,s]=S.read;
 return `<section class="block">${h2('继续学习')}${row('resume-read',sectionName(ci,chapter(ci,ch),s),courses[ci].name,'续读','book')}${run&&!run.finished?row('resume',run.label,'第 '+(run.i+1)+' 题，共 '+run.ids.length+' 题','继续','quiz'):''}${d&&d.i<d.ids.length?row('resume-card',d.title,'第 '+(d.i+1)+' 张，共 '+d.ids.length+' 张','继续','card'):''}</section>`;
}
function subject(ci){
 const c=courses[ci],ids=c.banks[0],done=ids.filter(id=>S.records[id]),good=done.filter(id=>S.records[id].good).length;
 const cWrong=wrong().filter(id=>Q.get(id).ci===ci),unseen=ids.length-done.length;
 const links=[['random:'+ci,'全部随机自测'],['new:'+ci,'未做 '+unseen],['wrong:'+ci,'错题 '+cWrong.length]];
 if(ci<5)links.push(['exam:'+ci,'模拟考试']);
 if(c.yati)links.push(['collection:'+ci+':yati','期末押题']);
 if(ci===3)links.push(['extra:3','学习通 93 题']);
 if(ci===4)links.push(['order','流程排序'],['multi','多选'],['indefinite','不定项']);
 if(c.comparisons)links.push(['collection:'+ci+':compare','易混对比'],['collection:'+ci+':quick','考前速查'],['recall:'+ci,'主动回忆']);
 if(c.cards.length)links.push(['all-cards:'+ci,'全部背诵']);
 const table=c.chapters.map(h=>{
 const seen=S.pages[ci+'/'+h.i]?.length||0, n=h.ids.filter(id=>S.records[id]).length;
 if(filter==='weak'&&!h.ids.some(id=>S.records[id]?.wrong)||filter==='unseen'&&n&&n===h.ids.length||filter==='unread'&&seen) return '';
 const intro=[h.sections.length?seen+'/'+h.sections.length+' 节已读':'',h.ids.length?n+'/'+h.ids.length+' 题已做':''].filter(Boolean).join(' · ');
 return `<section class="lesson"><div class="between">${btn((h.sections.length?'read':'test')+':'+ci+':'+h.i+':0',enc(h.title),'lsName')}</div><small>${intro}</small>
 <div class="buttons">${h.sections.length?btn('read:'+ci+':'+h.i+':0',ci===5?'阅读':'精讲','link'):''}${h.deck.length?btn('deck:'+ci+':'+h.i,'背诵','link'):''}${h.ids.length?btn('test:'+ci+':'+h.i,'自测','link')+btn('study:'+ci+':'+h.i,'背选择题','link'):''}</div></section>`
 }).join('');
 return `<div class="standard">${startTitle(c.name,`已做 ${done.length} / ${ids.length} 题　正确率 ${done.length?pct(good,done.length)+'%':'—'}`)}${progress(done.length,ids.length)}
 <div class="buttons shortcuts">${links.map(([a,t],k)=>btn(a,t,k?'soft':'primary')).join('')}</div>
 ${h2('课程目录',btn('filters',({weak:'有错题',unseen:'自测未完成',unread:'未读'})[filter]||'全部'+ic('chev',16),'small'))}
 <div>${table||'<p class="empty">本次筛选没有结果。换个条件试试。</p>'}</div></div>`;
}
function collection(ci,key){
 const c=courses[ci],title=({compare:'易混对比',quick:'考前速查',yati:'期末押题'})[key];
 const disclosure=(t,d)=>`<details><summary>${enc(t)}</summary><div class="pre">${d}</div></details>`;
 let body='';
 if(key==='compare')body=c.comparisons.map(x=>disclosure(x.title,`<div class="tablewrap"><table>${[x.cols,...x.rows].map(r=>'<tr>'+r.map(k=>'<td>'+enc(k)+'</td>').join('')+'</tr>').join('')}</table></div>${enc(x.note)}`)).join('');
 if(key==='quick')body=c.quick.map(x=>disclosure(x.title,enc(x.lines.join('\n')))).join('')+h2('考前问答')+c.finalQ.map(o=>disclosure(o.q,enc(o.a))).join('');
 if(key==='yati'){
   body=`<div class="buttons">${btn('extra:'+ci,'押题自测 · '+c.banks[1].length+' 题','primary')}${btn('extra-study:'+ci,'看答案背题','outline')}</div>`;
   for(const [k,t] of [['shared','共用题干'],['short','简答题'],['cases','模拟病例']]){
     const arr=c.yati[k]; if(arr?.length)body+=h2(t+' · '+arr.length)+arr.map(x=>disclosure(x.title,enc(x.body))).join('');
   }
 }
 return `<div class="standard collection">${startTitle(title,c.name)}${body}</div>`;
}

const letter=i=>String.fromCharCode(65+i);
const answerText=q=>q.answer.map(letter).join(q.type==='order'?'、':'');
function typeName(q){return ({multi:'多选题',indefinite:'不定项',order:'流程排序',judge:'判断题',case:'病例题'})[q.type]||'单选题'}
function qLink(q){
 if(!q.ch||!chapter(q.ci,q.ch)?.sections.length)return btn('subject:'+q.ci,'查看课程','link');
 const h=chapter(q.ci,q.ch);
 const i=Math.max(0,h.sections.findIndex(s=>q.kp&&(s.title.includes(q.kp)||q.kp.includes(s.title))));
 return btn('read:'+q.ci+':'+q.ch+':'+i,ic('book',17)+'回看本章','link');
}
function clock(r){
 const left=Math.max(0,Math.ceil((r.end-Date.now())/1000));return num(Math.floor(left/60))+':'+num(left%60);
}
function runView(){
 const r=getRun();if(!r)return subjects();
 if(r.finished)return summary(r);
 const id=r.ids[r.i],q=Q.get(id),c=courses[q.ci],p=r.picks[id]||[],ok=r.answers[id],exam=r.mode==='exam',study=r.mode==='study',ans=ok!==undefined,open=study||ans;
 const multi=['multi','order','indefinite'].includes(q.type),heading=r.label;
 const spot=r.i+1,limit=r.ids.length,atEnd=spot===limit;
 const choices=q.options.map((text,i)=>{
   const pick=p.includes(i),correctOne=q.answer.includes(i);
   let status=open?(correctOne?'right':pick?'miss':''):pick?'checked':'';
   let hint=q.type==='order'?(open&&correctOne?'第 '+(q.answer.indexOf(i)+1)+' 步':pick?String(p.indexOf(i)+1):''):open&&(correctOne||pick)?ic(correctOne?'check':'close',20):'';
   return btn('choose:'+i,`<span class="letter">${letter(i)}</span><span class="grow">${enc(text)}</span>${hint?'<span class="hint">'+hint+'</span>':''}`,'choice '+status,`aria-pressed="${pick}" ${open?'disabled':''}`);
 }).join('');
 const segment=limit<=20?`<div class="runbars">${r.ids.map((k,i)=>`<i class="${i===r.i?'here':(exam?r.picks[k]?.length:r.answers[k]!==undefined)?'filled':''}"></i>`).join('')}</div>`:progress(spot,limit);
 const quiznav=`<div class="between qtop">${btn('subject:'+q.ci,c.name+ic('chev',17),'courseLink')}${btn('grid',ic('grid',16)+'答题卡','small')}</div>`;
 const switchBtns=exam?`<span class="time">${ic('timer',18)} <span id="clock">${clock(r)}</span></span>`:`<div class="seg">${btn('quizmode','自测',!study?'active':'')}${btn('studymode','背题',study?'active':'')}</div>`;
 const explanation=`<section class="explanation" id="answer" role="status"><div class="between"><b class="${ok===false?'bad':'blue'}">${study?'参考答案':ok?'回答正确':'答错了 · 正确答案'}　${answerText(q)}</b>${qLink(q)}</div>
  ${q.type==='order'&&p.length?'<p>你的顺序　'+p.map(letter).join('、')+'</p>':''}
  <details ${S.explain||study?'open':''}><summary>查看解析</summary><div class="pre">${enc(q.explain.replace(/^正确答案：.*\n/,''))}</div></details>
  </section>`;
 return `<div class="test">
 <aside class="session">${quiznav}
 <div class="runTitle"><h1>${enc(heading)}</h1>${switchBtns}</div>
 <div class="amount"><span>${num(spot)}</span><em>/</em>${num(limit)}</div>${segment}
 <div class="sessionStats">${exam?'统一交卷后显示解析':study?'背题不计入成绩':'答对 '+Object.values(r.answers).filter(Boolean).length+'　答错 '+Object.values(r.answers).filter(v=>!v).length+'　剩余 '+(limit-Object.keys(r.answers).length)}</div>
 <div class="runTools">${exam?btn('submitExam','提前交卷','outline'):btn('change',ic('set',18)+'换一组','outline')+qLink(q)}</div>
 </aside>
 <article class="question">
 <div class="qtag between"><div>${typeName(q)}${q.type==='order'?sep+'依次点选，可再次点按取消':q.type==='multi'?sep+'选择所有正确选项':''}</div>
 <div class="buttons">${exam?btn('submitExam','交卷','mobileTools link'):btn('change','换一组','mobileTools link')}${ib('star','bookmark',S.stars.includes(id)?'取消收藏':'收藏本题',S.stars.includes(id))}${ib('qnote','note','题目笔记')}</div></div>
 <h2>${enc(q.stem)}</h2>
 <div class="choices">${choices}</div>
 ${S.notes[id]?'<blockquote>我的笔记<br>'+enc(S.notes[id])+'</blockquote>':''}
 ${open?explanation:''}<div class="qActions">${btn('prev','上一题','outline',r.i?'':'disabled')}
 ${!open&&!atEnd&&!exam?btn('skip','跳过','link'):''}
 ${open||exam?btn('next',atEnd?(exam?'交卷':'完成本组'):'下一题','primary'):btn('confirm','确认答案','primary',!p.length?'disabled':'')}</div>
 ${!exam&&!open?'<div class="miniHelp">试用记录与正式进度分开保存</div>':''}
 </article></div>`;
}
function summary(r){
 const n=Object.values(r.answers).filter(Boolean).length,ds=r.ids.filter(k=>r.answers[k]===false),pending=r.ids.filter(k=>r.answers[k]===undefined);
 return `<div class="standard">${startTitle(r.mode==='study'?'背题完成':'本组小结',r.label)}
 ${r.mode!=='study'?`<div class="numbers"><b>${n}<small>答对</small></b><b>${ds.length}<small>答错</small></b><b>${pending.length}<small>未答</small></b></div>`:''}
 <div class="buttons">${ds.length?btn('again-wrong','重做错题','primary'):''}${pending.length&&r.mode!=='study'?btn('unfinished','补做未答题','outline'):''}${btn('again','再来一遍','soft')}${btn('subjects','更换课程','outline')}</div>
 ${r.ids.map((k,i)=>{const q=Q.get(k);return `<details><summary>${i+1}. ${enc(q.stem)}</summary><p>${enc(q.options.map((o,j)=>letter(j)+'. '+o).join('　'))}</p>${r.mode!=='study'?'<p>你的答案　'+(r.picks[k]?.map(letter).join('')||'未答')+'</p>':''}<b>正确答案　${answerText(q)}</b><p class="pre">${enc(q.explain)}</p>${qLink(q)}</details>`}).join('')}</div>`;
}
function cardView(){
 const d=getDeck();if(!d)return reviewView();
 if(d.i>=d.ids.length)return `<div class="standard">${startTitle('本轮背诵完成',d.title)}<div class="numbers"><b>${d.ids.length-d.again.length}<small>记住了</small></b><b>${d.again.length}<small>再复习</small></b></div><div class="buttons">${d.again.length?btn('again-card','再背未掌握','outline'):''}${btn('deck-test','去自测','primary')}${btn('resume-read','继续精讲','link')}</div></div>`;
 const k=C.get(d.ids[d.i]);
 return `<div class="standard flash">${trail(k.ci,'背诵')}<div class="between"><b>${enc(d.title)}</b><small>${d.i+1} / ${d.ids.length}</small></div>${progress(d.i+1,d.ids.length)}
 ${btn('flip',`<small>${cardOpen?'参考答案':'先回想，再翻面'}</small><strong>${enc(k.front)}</strong>${cardOpen?'<span class="pre">'+enc(k.back)+'</span>':''}<span class="blue">${cardOpen?'收起答案':'点按翻面'}</span>`,'flashFace')}
 <div class="buttons">${cardOpen?btn('remember:0','再背一次','outline')+btn('remember:1','记住了','primary'):btn('flip','查看答案','primary')}${btn('read:'+k.ci+':'+k.ch+':0','回看本章','link')}</div></div>`;
}
function reviewView(){
 const list=filter==='star'?S.stars:filter==='book'?S.marks:filter==='note'?Object.keys(S.notes).filter(k=>S.notes[k]):wrong();
 const links=[['','错题',wrong().length],['star','收藏',S.stars.length],['book','书签',S.marks.length],['note','笔记',Object.values(S.notes).filter(Boolean).length]];
 return `<div class="standard">${h2('复习')}${S.review.length?row('due','待背卡片','再背一次的卡片会留在这里',S.review.length+' 张','card'):''}
 <div class="buttons reviewTabs">${links.map(([k,t,n])=>btn('tab:'+k,t+' '+n,filter===k?'soft':'')).join('')}</div>
 ${!filter?'<p class="quiet">错题连续答对两次后移出。</p>':''}
 ${['','star'].includes(filter)&&list.length?btn('review-all',filter?'练习收藏题':'开始错题重练','primary'):''}
 ${list.map(id=>{
   if(Q.has(id)){const q=Q.get(id);return row('single:'+id,q.stem,filter==='note'?S.notes[id]:courses[q.ci].name,filter?'练习':S.records[id].streak?'待巩固':'重练')}
   const [ci,ch,s]=id.split('/').map(Number);return row('read:'+ci+':'+ch+':'+s,sectionName(ci,chapter(ci,ch),s),S.notes[id]||courses[ci].name,'阅读');
 }).join('')||'<p class="empty">这里还没有内容</p>'}
 ${resumeList()}</div>`;
}
function report(){
 const all=Object.values(S.records), pass=all.filter(r=>r.good).length;
 return `<div class="standard">${h2('学习记录',btn('settings','试用进度','link'))}
 <div class="numbers"><b>${all.length}<small>已做题目</small></b><b>${pct(pass,all.length)}%<small>最近一次答对率</small></b><b>${S.known.length}<small>已记住卡片</small></b></div>
 ${h2('近七天练习量')}
 <div class="week">${Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const n=S.totals[d.toLocaleDateString('sv-SE')]||0;return `<div>${n}<i style="height:${3+65*n/Math.max(...Object.values(S.totals),1)}px"></i>${i===6?'今天':'周'+'日一二三四五六'[d.getDay()]}</div>`}).join('')}</div>
 ${h2('分科进度')}${courses.flatMap(c=>c.banks.map((ids,b)=>{
 if(!ids.length)return '';
 const done=ids.filter(k=>S.records[k]),w=done.filter(k=>S.records[k].wrong),mastered=done.filter(k=>S.records[k].wasWrong&&!S.records[k].wrong).length;
 return row('subject:'+c.idx,c.name+(b?c.idx===3?' · 学习通':' · 押题':''),'已做 '+done.length+' / '+ids.length+'　错题 '+w.length+'　已掌握 '+mastered,done.length?pct(done.filter(k=>S.records[k].good).length,done.length)+'%':'—');
 })).join('')}
 <p class="footnote">预览含一组示例答题记录。七天图只统计你在预览中提交的练习和背诵，不读取正式账号。</p>
 </div>`;
}

function paint(moveToTop=false){
 const isRead=page==='read'||page==='home'&&isA();
 document.body.className=mode+(S.large?' large':'')+(isRead?' readerPage':'')+(page==='home'&&!isA()||page==='quiz'?' quizPage':'');
 const screen={home:()=>isA()?reading(...S.read):runView(),subjects,subject,read:()=>reading(...S.read),quiz:runView,review:reviewView,report,collection,cards:cardView};
 root.innerHTML=topNav()+'<main>'+screen[page](...params)+'</main>';
 if(moveToTop){scrollTo(0,0);const current=root.querySelector('.directory .sub.active');if(current&&current.offsetTop>window.innerHeight*0.78)current.parentNode.parentNode.scrollTop=current.offsetTop-210}
 save();
}

const toggle=(items,key)=>{let i=items.indexOf(key);if(i<0)items.push(key);else items.splice(i,1)};
function tick(){S.totals[today()]=(S.totals[today()]||0)+1}
function saveAnswer(r,q){const before=r.answers[q.id];grade(r,S.records,q);if(before===undefined&&r.answers[q.id]!==undefined)tick()}
function endSet(r){
 if(r.finished)return;
 if(r.mode==='exam')r.ids.forEach(k=>saveAnswer(r,Q.get(k)));
 r.finished=true;save();paint(true);
}
function showSheet(r){
 modal('答题卡',`<div class="legend">${r.mode==='exam'?'蓝色为已作答，交卷后统一判分':r.mode==='study'?'点按题号跳题':'绿色为答对，红色为答错，空白为未答'}</div><div class="grid">${r.ids.map((id,i)=>btn('jump:'+i,i+1,(r.i===i?'current ':'')+(r.answers[id]===false?'miss':r.answers[id]?'right':r.picks[id]?.length?'checked':''))).join('')}</div>${r.mode==='exam'?btn('submitExam','交卷','primary'):btn('end','结束本组','outline')}`);
}
function settings(){
 modal('学习设置',onoff('large','放大正文字号')+onoff('explain','提交后展开解析')+onoff('mask','精讲遮答')+
 `<div class="privacy"><b>试用记录</b><p>这里使用课程原文和示例进度，${volatile?'当前浏览器无法持久保存，刷新后可能丢失。':'练习记录仅保存在这个浏览器。'}正式账号、云同步与旧进度保持独立。</p></div>`+
 btn('reset','重置试用记录','danger link'));
}
function search(query=''){
 const key=query.trim().toLowerCase(),out=[],match=t=>String(t).toLowerCase().includes(key);
 if(!key)return courses.map(c=>row('subject:'+c.idx,c.name,'','',c.icon)).join('');
 for(const c of courses){
 if(match(c.name))out.push(row('subject:'+c.idx,c.name,'课程'));
 for(const h of c.chapters){
   if(match(h.title))out.push(row((h.sections.length?'read':'test')+':'+c.idx+':'+h.i+':0',h.title,c.name));
   h.sections.forEach((s,i)=>{if(out.length<45&&match(JSON.stringify(s)))out.push(row('read:'+c.idx+':'+h.i+':'+i,s.title,c.name+' · '+h.tab))});
 }}
 for(const q of Q.values()){if(out.length>=60)break;if(match(q.stem)||match(q.kp))out.push(row('single:'+q.id,q.stem,courses[q.ci].name+' · '+typeName(q)))}
 return out.slice(0,60).join('')||'<p class="empty">未找到，换个关键词试试。</p>';
}
function showSearch(){
 modal('搜索课程、考点和题目','<input id="find" type="search" aria-label="搜索" placeholder="试试「心梗」或「青霉素」"><div id="found">'+search()+'</div>');
 const el=sheet.querySelector('#find');el.focus();el.oninput=()=>{sheet.querySelector('#found').innerHTML=search(el.value)};
}
let pending=null,noteKey;
function editNote(k){
 noteKey=k;
 modal('我的笔记','<textarea rows="6" maxlength="4000" aria-label="我的笔记" placeholder="用自己的话记下来…">'+enc(S.notes[k])+'</textarea><div class="buttons">'+btn('save-note','保存笔记','primary')+btn('close','取消','outline')+'</div>');sheet.querySelector('textarea').focus();
}
function invoke(key){
 const [cmd,x,y,z]=key.split(':'),ci=+x,ch=+y,c=courses[ci],h=c?chapter(ci,ch):null;
 const r=getRun(),id=r?.ids[r?.i],q=Q.get(id),d=getDeck(),[rc,rh,rs]=S.read,lesson=chapter(rc,rh),chapterKey=S.read.join('/');
 if(cmd==='save-note'){S.notes[noteKey]=sheet.querySelector('textarea').value.trim();sheet.close();paint();return toast('笔记已保存')}
 if(sheet.open)sheet.close();
 switch(cmd){
 case 'home':return home();
 case 'mode':return switchMode(x);
 case 'back':return back();
 case 'close':return;
 case 'accept':{const fn=pending;pending=null;return fn?.()}
 case 'subjects':case 'review':case 'report':return nav(cmd);
 case 'subject':return nav('subject',[ci]);
 case 'collection':return nav('collection',[ci,y]);
 case 'settings':return settings();
 case 'setting':S[x]=!S[x];paint();return settings();
 case 'reset':
   pending=()=>{S=initial(library);home();toast('已恢复示例进度')};
   return modal('重置试用记录？','<p>将清除试用中的笔记、答题和背诵记录，不影响学习站里的数据。</p><div class="buttons">'+btn('close','取消','outline')+btn('accept','重置试用','primary')+'</div>');
 case 'search':return showSearch();
 case 'resume-read':return read(rc,rh,rs);
 case 'resume':return nav('quiz');
 case 'resume-card':return nav('cards');
 case 'read':return read(ci,ch,+z||0);
 case 'next-section':return rs+1<lesson.sections.length?read(rc,rh,rs+1):read(rc,rh+1,0);
 case 'mask':S.mask=!S.mask;shown.clear();return paint();
 case 'reveal':shown.add(ci);return paint();
 case 'note':return editNote(chapterKey);
 case 'qnote':return editNote(id);
 case 'mark':toggle(S.marks,chapterKey);paint();return toast(S.marks.includes(chapterKey)?'已加入复习书签':'已移除书签');
 case 'index':{
    modal('课程目录',chapterIndex(rc,rh,rs));
    const active=sheet.querySelector('.sub.active');
    if(active)sheet.scrollTop=Math.max(0,active.offsetTop-sheet.clientHeight*.42);
    return;
 }
 case 'practice-tools':return modal('本章练习',document.querySelector('.helper').innerHTML);
 case 'section-deck':{
   const ids=lesson.deck.filter(k=>k.includes('/k'+rh+'-'+rs+'-')||k.endsWith('/b'+rh+'-'+rs));
   return deck(ids.length?ids:lesson.deck,sectionName(rc,lesson,rs));
 }
 case 'section-quiz':{
   const t=sectionName(rc,lesson,rs),exact=lesson.ids.filter(k=>{const kp=Q.get(k).kp;return kp&&kp.length>=2&&(t.includes(kp)||kp.includes(t))});
   return launch((exact.length?exact:lesson.ids).slice(0,5),exact.length?t:lesson.tab+' · 本章练习');
 }
 case 'filters':return modal('筛选章节',[['','全部章节'],['unread','未读'],['unseen','自测未完成'],['weak','有错题']].map(([v,t])=>row('tab:'+v,t,'',filter===v?ic('check'):'')).join(''));
 case 'tab':filter=x;return paint();
 case 'random':return launch(mixed(c.banks[0]),c.name+' · 随机练习');
 case 'new':return launch(mixed(c.banks[0].filter(k=>!S.records[k])),c.name+' · 未做题');
 case 'wrong':return launch(wrong().filter(k=>Q.get(k).ci===ci),c.name+' · 错题重练');
 case 'extra':case 'extra-study':return launch(c.banks[1],ci===3?'学习通专项':'期末押题',cmd==='extra'?'quiz':'study');
 case 'order':case 'multi':case 'indefinite':return launch(courses[4].banks[0].filter(k=>Q.get(k).type===cmd),'机能实验学专项');
 case 'exam':return launch(mixed(c.banks[0].filter(k=>!Q.get(k).ext)).slice(0,50),c.name+' · 60 分钟模拟','exam');
 case 'test':case 'study':return launch(h.ids,h.tab,cmd==='test'?'quiz':'study');
 case 'single':return launch([x],'单题练习');
 case 'all-cards':return deck(mixed(c.cards.map(k=>k.id)),c.name);
 case 'recall':return deck(c.cards.filter(k=>k.id.startsWith(c.key+'/q')).map(k=>k.id),c.name+' · 主动回忆');
 case 'due':return deck(S.review,'待背卡片');
 case 'deck':return deck(h.deck,h.tab);
 case 'flip':cardOpen=!cardOpen;return paint();
 case 'remember':{
   const card=d.ids[d.i++];tick();
   S.review=S.review.filter(k=>k!==card);S.known=S.known.filter(k=>k!==card);
   if(ci)S.known.push(card);else {d.again.push(card);S.review.push(card)}
   cardOpen=false;return paint(true);
 }
 case 'again-card':return deck(d.again,d.title);
 case 'deck-test':{
   const k=C.get(d.ids[0]),chp=chapter(k.ci,k.ch);
   return chp.ids.length?launch(chp.ids.slice(0,5),chp.tab):nav('subject',[k.ci]);
 }
 case 'review-all':return launch(filter==='star'?[...S.stars]:wrong(),filter==='star'?'收藏练习':'错题重练');
 case 'star':toggle(S.stars,id);paint();return toast(S.stars.includes(id)?'已收藏到复习页':'已取消收藏');
 case 'grid':return showSheet(r);
 case 'jump':r.i=ci;return paint(true);
 case 'change':return modal('选择练习',courses.map(c=>row('short:'+c.idx,c.name,'随机 10 题','',c.icon)).join('')+row('subjects','按章节选题','','','list'));
 case 'short':return launch(mixed(c.banks[0]).slice(0,10),c.name+' · 10 题快练');
 case 'studymode':case 'quizmode':{
  if(r.mode==='exam')return;
  if(cmd==='studymode')r.mode='study';
  if(cmd==='quizmode')r.mode='quiz';
  return paint();
 }
 case 'choose':{
  if(r.answers[id]!==undefined||r.mode==='study'||!q.options[ci])return;
  const picked=r.picks[id]||[];
  if(['order','multi','indefinite'].includes(q.type)){toggle(picked,ci);r.picks[id]=picked}
  else r.picks[id]=[ci];
  return paint();
 }
 case 'confirm':if(r.mode!=='quiz'||!r.picks[id]?.length)return;
   saveAnswer(r,q);paint();document.querySelector('#answer')?.scrollIntoView({block:'nearest',behavior:'smooth'});return;
 case 'prev':r.i=Math.max(0,r.i-1);return paint(true);
 case 'skip':case 'next':
   if(r.i+1<r.ids.length){r.i++;return paint(true)}
   if(r.mode==='exam')return invoke('submitExam');
   return endSet(r);
 case 'submitExam':case 'end':{
   if(r.mode==='study')return endSet(r);
   const count=r.ids.filter(k=>r.mode==='exam'?r.picks[k]?.length:r.answers[k]!==undefined).length;
   pending=()=>endSet(r);
   return modal(r.mode==='exam'?'确认交卷？':'结束本组？',`<p>已答 ${count} 题，剩余 ${r.ids.length-count} 题。${r.mode==='exam'?'交卷后统一判分。':''}</p><div class="buttons">${btn('close','返回','outline')}${btn('accept','确认结束','primary')}</div>`);
 }
 case 'again':return launch(r.ids,r.label,r.mode);
 case 'again-wrong':return launch(r.ids.filter(k=>r.answers[k]===false),'本组错题');
 case 'unfinished':return launch(r.ids.filter(k=>r.answers[k]===undefined),'未完成练习');
 }
}
document.addEventListener('click',ev=>{
 if(ev.target===sheet){const b=sheet.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)sheet.close()}
 const target=ev.target.closest('[data-do]');if(target&&!target.disabled)invoke(target.dataset.do);
});
document.addEventListener('keydown',e=>{
 if(sheet.open||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('textarea,input'))return;
 if(e.key==='/'){e.preventDefault();return showSearch()}
 if(/^[1-9]$/.test(e.key)&&document.querySelector('.choices'))invoke('choose:'+(+e.key-1));
});
setInterval(()=>{
 for(const run of Object.values(S.runs)){
   if(run.mode!=='exam'||run.finished)continue;
   if(Date.now()>=run.end){if(sheet.open)sheet.close();endSet(run);toast('模拟考试已到时，已完成判分')}
 }
 const timer=document.getElementById('clock');if(timer)timer.textContent=clock(getRun());
},1000);
paint(true);
})();
