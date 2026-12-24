'use strict';
// Exercise the actual course engines. No network, real user data, or demo code.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const w=structuredClone(require('./course-source.cjs')());
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const medical=['yaoli','pathology','zhenduan'],folders=[...medical,'yufang','jineng','language'];
const empty=()=>{};
function runtime(course,db={}){
 const nodes=new Map();
 function node(id){
  if(!nodes.has(id))nodes.set(id,{dataset:{},style:{setProperty:empty},innerHTML:'',value:'',textContent:'',addEventListener:empty,setAttribute:empty,removeAttribute:empty,querySelectorAll:()=>[],querySelector:()=>null,insertAdjacentHTML:empty,children:[],appendChild:empty,remove:empty,click:empty,classList:{add:empty,remove:empty,toggle:empty,contains:()=>false}});
  return nodes.get(id);
 }
 const doc={getElementById:node,body:node('body'),documentElement:node('html'),querySelector:()=>null,querySelectorAll:()=>[],createElement:node,addEventListener:empty};
 doc.body.dataset.course=course;
 const c={...w,document:doc,localStorage:{getItem:k=>db[k]||null,setItem:(k,v)=>db[k]=v,removeItem:k=>delete db[k]},location:{hash:'#/home',protocol:'https:'},
 addEventListener:empty,scrollTo:empty,confirm:()=>true,setInterval:()=>1,clearInterval:empty,setTimeout:()=>1,clearTimeout:empty,requestAnimationFrame:empty,URLSearchParams,Blob,URL:{createObjectURL:b=>{c.download=b;return 'blob:local'},revokeObjectURL:empty},history:{replaceState:empty},navigator:{}};
 c.window=c;vm.createContext(c);
 const run=code=>vm.runInContext(code,c,{timeout:2600});
 run(read('focus.js'));
 if(medical.includes(course)){
   run(read('room.js'));
   const js=read(course+'/app.js').replace(/\}\)\(\);\s*$/,`window.api={KEY,CHAPTERS,RECITE,byId,reciteMark,normalizeState,save,exportState,state,viewHome,viewLearn,viewReport,viewSettings,viewWrong,viewQuizHub,viewQuiz,viewSummary,viewRecite,viewCompare,viewQuick,viewRecall,openSheet,wrongIds,startSession,startExam,requestFinish,finishSession,pickOption,applyRecord,quizRollup,startRecite,reciteStats,render};})();`);
   run(js);
 }else if(course==='yufang'){
   run(read('yufang/app.js').replace(/  init\(\);\s*\}\)\(\);\s*$/,`window.api={state,normalizeState,viewHome,viewExamSetup,viewKnowledgeChapter,viewXuetong,viewReport,viewSettings,viewPractice,viewExamRun,viewWrong,viewCustom,gradeSelection,startSession,save,allById};render=function(){};})();`));
 }else if(course==='language'){
   run(read('language/app.js').replace(/\}\)\(\);\s*$/,`window.api={state,save,viewLesson,viewLangList,viewFavorites,viewZhList,viewTrain,viewRecords,viewHome};})();`));
 }else if(course==='jineng'){
   run(read('jineng/index.html').split('<script>\nvar QUESTIONS')[1] ? 'var QUESTIONS'+read('jineng/index.html').split('<script>\nvar QUESTIONS')[1].split('</script>')[0] : read('jineng/index.html').match(/<script>\s*([\s\S]+?)<\/script>/)[1]);
   c.api=c;
 }
 return {api:c.api,c,node,db};
}
const valid=s=>{assert.ok(s.length>10);assert.equal(s.match(/undefined|NaN|\[object Object\]/)?.[0],undefined)};
test('six entry points, local assets, cache versions and original scripts',()=>{
 for(const d of ['',...folders]){
  const at=d?d+'/':'',html=read(at+'index.html'),v=JSON.parse(read(at+'version.json')).version;
  assert.ok(html.includes('cloud-sync.js'));assert.ok(!html.includes('study-preview-'));
  if(d!=='yufang')assert.match(html,new RegExp('data-version="'+v+'"'));
  for(const [,f] of html.matchAll(/(?:src|href)="([^"?#]+)(?:\?[^"]*)?"/g)){
   if(!f.startsWith('data:')&&!f.includes('://')&&!f.endsWith('/'))assert.ok(fs.existsSync(path.resolve(__dirname,'..',at,f)),at+f);
  }
 }
 assert.equal(read('v2/index.html').includes('url=../index.html'),true);
});
test('live directory and 1846 search results map to native course IDs',()=>{
 let win={};vm.runInNewContext(read('directory.js')+read('questions.js'),{window:win});
 assert.deepEqual(structuredClone(win.studyDirectory),JSON.parse(JSON.stringify(require('./index-courses.cjs')(w))));
 const qs=structuredClone(win.studyQuestions);
 assert.equal(qs.length,1846);assert.deepEqual(qs,require('./question-index.cjs')(w));
 assert.equal(new Set(qs.map(([i,id])=>i+'/'+id)).size,1846);
 assert.equal(qs.filter(([i,id,q])=>id==null||!q).length,0);
});
for(const [i,name] of medical.entries()){
 test(name+' renders every chapter, comparison, report, quiz, wrong and settings from old state',()=>{
  const {api:a}=runtime(name);
  assert.equal(a.RECITE.length,[215,208,234][i]);
  for(const ch of a.CHAPTERS){
   const s=a.viewLearn(new URLSearchParams('ch='+ch.i));
   valid(s);assert.equal(s.split('class="kcard"').length-1,ch.sections.length);
  }
  [a.viewHome(),a.viewReport(),a.viewSettings(),a.viewWrong(new URLSearchParams()),a.viewQuizHub(),a.viewRecite(),a.viewCompare(new URLSearchParams()),a.viewQuick(),a.viewRecall()].forEach(valid);
 });
 test(name+' actual marking, consecutive right, wrong and starred including predictions',()=>{
  const {api:a}=runtime(name);
  for(const q of a.byId.values()){
    a.applyRecord(q,q.answer);assert.equal(a.state.records[q.id].correct,true,q.id);
  }
  assert.equal(a.quizRollup().done,[197,340,119][i]);
  const q=[...a.byId.values()].find(x=>x.yati)||[...a.byId.values()][0];
  const wrong=[0,1,2].find(k=>![q.answer].flat().includes(k));
  a.applyRecord(q,wrong);assert.ok(a.wrongIds().includes(q.id));
  a.state.stars=[q.id];for(let tab of ['star','wrong'])assert.ok(a.viewWrong(new URLSearchParams('tab='+tab)).includes('data-id="'+q.id+'"'));
  a.applyRecord(q,q.answer);assert.equal(a.state.records[q.id].streak,1);
  a.applyRecord(q,q.answer);assert.ok(!a.wrongIds().includes(q.id));assert.equal(a.state.records[q.id].mastered,true);
 });
 test(name+' exam secrecy in answers and sheet, cancel, timeout, results and full review',()=>{
  const {api:a,c,node,db}=runtime(name);
  a.startExam();const s=a.state.session;assert.ok(s.exam);assert.equal(s.ids.length,50);
  const j=s.ids.findIndex(id=>!Array.isArray(a.byId.get(id).answer));s.idx=j;const q=a.byId.get(s.ids[j]);
  a.pickOption(0);a.pickOption(q.answer);assert.equal(s.answers[q.id].correct,true);
  const text=a.viewQuiz();assert.doesNotMatch(text,/正确答案|回答正确|class="opt correct|<details class="explain"/);
  a.openSheet();assert.doesNotMatch(node('modal-root').innerHTML,/sheet-num[^"]* (ok|bad)/);assert.equal(a.quizRollup().done,0);
  c.confirm=()=>false;a.requestFinish();assert.ok(a.state.session);
  s.deadline=Date.now()-3000;a.save();const second=runtime(name,db).api;
  assert.equal(second.state.session,null);assert.ok(second.state.lastGroup.exam);assert.equal(second.quizRollup().done,1);
  const summary=second.viewSummary();assert.ok(summary.includes('逐题回顾'));assert.equal(summary.split('<article class="qcard">').length-1,50);
 });
 test(name+' save, backup, reload note, section, quiz and card positions',async()=>{
  const {api:a,c,db}=runtime(name);a.state.notebook['1-0']={text:'<笔记> & 复习',pin:true};a.state.readAt[1]=1;
  a.startRecite(a.RECITE.slice(0,5).map(x=>x.key),'本节',{ch:1});a.state.recite.session.revealed=true;a.reciteMark(true);
  a.startSession([...a.byId.keys()].slice(0,5),'自测');a.state.session.idx=2;a.save();a.exportState();
  const backup=JSON.parse(await c.download.text());
  for(const st of [a.normalizeState(backup),runtime(name,db).api.state]){
   assert.equal(st.notebook['1-0'].text,'<笔记> & 复习');assert.equal(st.readAt[1],1);
   assert.equal(st.session.idx,2);assert.equal(st.recite.session.pos,1);assert.equal(st.recite.session.revealed,false);
  }
 });
}
test('legacy pharmacology correctness without original letters survives subsequent loads',()=>{
 const old={'yaoli-yati-v1':JSON.stringify({done:{'yl-1':true,'yl-2':true},wrong:{'yl-2':true}})};
 for(let n=0;n<3;n++){
  const a=runtime('yaoli',old).api;
  assert.ok(a.state.records['yl-1'].correct);assert.ok(a.state.records['yl-2'].inWrong);
  assert.equal(a.quizRollup().done,0);assert.equal(a.wrongIds().length,1);a.save();
 }
});
test('prevention 19 chapters, XT separate stores, annotations, random exercise, custom, exam and stats',()=>{
 const {api:a}=runtime('yufang');
 for(const ch of w.QUIZ_CHAPTERS)valid(a.viewKnowledgeChapter(ch.i));
 [a.viewHome(),a.viewXuetong(),a.viewCustom(),a.viewWrong('wrong'),a.viewReport(),a.viewSettings(),a.viewExamSetup()].forEach(valid);
 const raw={records:{},xt:{records:{}},anno:{}};
 for(const [id,q] of a.allById)(id.startsWith('xt-')?raw.xt:raw).records[id]={sel:q.answer};
 const q=w.QUIZ_DATA[0],m=w.XUETONG_DATA.find(q=>q.answer.length>1);
 raw.anno[q.id]={note:'本机笔记',strokes:[],noteStrokes:[]};raw.session={ids:[m.id],idx:0,pending:{[m.id]:m.answer[0]}};
 let s=a.normalizeState(raw);
 assert.equal(Object.keys(s.records).length,397);assert.equal(Object.keys(s.xt.records).length,93);
 assert.ok([...Object.values(s.records),...Object.values(s.xt.records)].every(r=>r.correct));
 assert.equal(s.session.pending[m.id],m.answer[0]);assert.equal(s.anno[q.id].note,'本机笔记');
 a.startSession([q.id],'第一章',{fresh:true});a.gradeSelection(q,q.answer);valid(a.viewPractice());assert.ok(a.state.records[q.id].correct);
 a.state.examActive={ids:[q.id],idx:0,marked:{},answers:{[q.id]:q.answer},startedAt:Date.now(),deadline:Date.now()+60000};
 assert.doesNotMatch(a.viewExamRun(),/正确答案|class="opt correct/);
});
test('lab uses original order, multi and indefinite answer keys and restores an old session',()=>{
 const {api:a,db}=runtime('jineng');assert.equal(a.QUESTIONS.length,196);
 for(const q of a.QUESTIONS){
  assert.ok(a.isCorrect(q,q.answer));if(q.type==='order')assert.ok(!a.isCorrect(q,[...q.answer].reverse().join('')));
 }
 const q=a.QUESTIONS.find(q=>q.type==='order');a.startSession([q.id],'流程',{kind:'chapter'});a.tapOption(q.answer[0]);a.save();
 assert.equal(runtime('jineng',db).api.store.session.ids[0],q.id);
});
test('language 16 lessons, 64 exercises, 28 speaking prompts, favorites and persistent drafts',()=>{
 const {api:a,db}=runtime('language');[a.viewHome(),a.viewFavorites(),a.viewRecords(),a.viewLangList('jp'),a.viewZhList()].forEach(valid);
 let n=0;for(const l of [...w.JP_LESSONS,...w.EN_LESSONS]){const s=a.viewLesson(l.id);valid(s);n+=s.split('class="quiz-q"').length-1}assert.equal(n,64);
 let k=0;for(const t of w.ZH_TRAININGS)t.topics.forEach((item,i)=>{valid(a.viewTrain(t.id,i));k++});assert.equal(k,28);
 a.state.drafts.abc='独立试用';a.save();assert.equal(runtime('language',db).api.state.drafts.abc,'独立试用');
});
