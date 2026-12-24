const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {catalogue,mixed,grade,correct,record,newRun,initial}=require('./core.js');
const src=structuredClone(require('./course-source.cjs')()),cat=catalogue(src),{list,questions,cards}=cat;
const load=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
test('six course counts, unique IDs, all chapter/section references',()=>{
 assert.deepEqual(list.map(c=>[c.chapters.length,...c.banks.map(b=>b.length)]),[[12,340,200],[8,197,240],[13,119,0],[19,397,93],[15,196,0],[23,64,0]]);
 assert.equal(questions.size,1846);
 assert.deepEqual(list.slice(0,3).map(c=>c.cards.length),[208,215,234]);
 assert.equal(cards.size,1580);
 assert.equal(list[0].yati.cases.length,9);assert.equal(list[0].yati.short.length,74);
 assert.equal(list[1].yati.short.length,12);
 for (const c of list){
  assert.deepEqual(c.chapters.flatMap(h=>h.ids).sort(),c.banks[0].slice().sort());
  assert.deepEqual(c.chapters.flatMap(h=>h.deck).sort(),c.cards.map(d=>d.id).sort());
  for(const h of c.chapters)assert.ok(h.ids.length||h.sections.length);
 }
});
test('each answer accepted, omitted/duplicated answers rejected, order matters for lab',()=>{
 for(const q of questions.values()){
   assert.ok(q.stem&&q.answer.length&&q.explain,q.id);
   assert.ok(correct(q,q.answer),q.id);assert.ok(!correct(q,q.answer.slice(1)),q.id);
   assert.ok(!correct(q,q.answer.concat(q.answer[0])),q.id);
   if(q.answer.length>1)assert.equal(correct(q,q.answer.slice().reverse()),q.type!=='order',q.id);
 }
});
test('fresh wrong, one right, reset streak on miss, two consecutive right',()=>{
 const records={},q=questions.get('pathology/0/6-1');
 for(const [right,wrong] of [[false,true],[true,true],[false,true],[true,true],[true,false]]){
  record(records,q,right?q.answer:[1]);assert.equal(records[q.id].wrong,wrong)
 }
});
test('no double scoring, study or blank answer cannot grade',()=>{
 const q=questions.get('yaoli/0/ppt-1-1'),s=newRun([q.id],'专题','study'),rec={};
 grade(s,rec,q);s.picks[q.id]=q.answer;grade(s,rec,q);assert.equal(Object.keys(rec).length,0);
 s.mode='quiz';grade(s,rec,q);grade(s,rec,q);assert.equal(rec[q.id].attempts,1);
 assert.deepEqual(new Set(mixed(list[1].banks[0])),new Set(list[1].banks[0]));
});
test('restored legacy homepage actions, chapter counts and resume controls',()=>{
 for(const [i,k] of ['PATHO','PHARM','ZHENDUAN'].entries()){
   const window={},c=list[i],state={visited:{},records:{},recite:{}};
   vm.runInNewContext(load('../room.js'),{window,document:{body:{dataset:{course:c.key}}}},{timeout:1000});
   const draw=()=>window.StudyRoom.home({chapters:src[k].chapters,state,esc:s=>s,stats:n=>({total:c.chapters[n-1].ids.length,done:0}),cards:()=>({total:2,known:1}),roll:{good:0,done:0,total:1},wrong:[],days:[{total:1,key:'2026-12-24',today:true}],chapter:1,compares:12});
   const html=draw();assert.match(html,/全部随机自测/);assert.match(html,/错题 \/ 待巩固 \/ 已掌握/);
   assert.equal(html.split('背选择题').length-1,c.chapters.filter(x=>x.ids.length).length);
   state.session={ids:[1,2],idx:1,title:'测试',study:true};state.recite.session={ids:[1,2],pos:0,title:'背诵',round:2};
   assert.match(draw(),/背题 · 2 \/ 2/);assert.match(draw(),/第 2 轮/);
   assert.doesNotMatch(draw(),/undefined|NaN/);
 }
});
test('cloud client offline fixtures: sync allowlist, merge latest timestamps, no preview writes',()=>{
 const keys=['yaoli-review-v1','yaoli-yati-v1','patho-review-v1','zhenduan-review-v1','yufang-quiz-v2','jineng-quiz-share-v1','daily-language-lab-v1'];
 const data=Object.fromEntries(keys.map(k=>[k,'{"done":1}']));
 data['study-preview-v2.04']='sample';
 const context={localStorage:{getItem:k=>data[k]||null,setItem:(k,v)=>{data[k]=v}},window:{}};
 const sync=load('../cloud-sync.js').split("  fetch('/api/health')")[0]+'window.api={snapshot,applyRemote};})();';
 vm.runInNewContext(sync,context,{timeout:1000});
 const {snapshot,applyRemote}=context.window.api;
 const a=snapshot();assert.deepEqual(Object.keys(a).sort(),keys.slice().sort());
 const k=keys[0];assert.equal(applyRemote({[k]:{ts:a[k].ts-1,v:'{}'}}),false);
 assert.equal(applyRemote({[k]:{ts:a[k].ts+1,v:'{"done":2}'},unexpected:{ts:999,v:'bad'}}),true);
 assert.equal(data[k],'{"done":2}');assert.equal(data.unexpected,undefined);
 assert.equal(data['study-preview-v2.04'],'sample');
});
function fixture(mode='a'){
 const elements={},storage={};
 const get=sel=>elements[sel]??={innerHTML:'',querySelector:get,showModal(){this.open=true},close(){this.open=false},scrollIntoView(){},focus(){}};
 const context={document:{body:{},querySelector:get,addEventListener(){}},window:{studyMaterial:src},location:{search:'?v='+mode},history:{replaceState(){}},setTimeout(){},clearTimeout(){},setInterval(){},scrollTo(){},scrollY:0,localStorage:{getItem:k=>storage[k],setItem(k,v){storage[k]=v}},URLSearchParams,catalogue,initial,newRun,grade,mixed};
 const app=load('app.js').replace('paint(true);\n})();','paint(true);\nwindow.harness={invoke,run:getRun,state:()=>S,reading,subject,collection,runView,search};})();');
 vm.runInNewContext(app,context,{timeout:2000});
 return {...context.window.harness,storage,html:()=>get('#app').innerHTML};
}
test('render the body of each chapter, subject and collection without missing text',()=>{
 const t=fixture();
 function check(str){assert.ok(str.length>100);assert.doesNotMatch(str,/undefined|NaN|\[object Object\]/)}
 for(const c of list){
  check(t.subject(c.idx));
  for(const h of c.chapters)for(let j=0;j<h.sections.length;j++)check(t.reading(c.idx,h.i,j));
  if(c.yati)check(t.collection(c.idx,'yati'));
  if(c.quick)check(t.collection(c.idx,'quick'));
  if(c.comparisons)check(t.collection(c.idx,'compare'));
 }
 assert.match(t.search('青霉素'),/青霉素/);
});
test('A reading, flashcards, quiz, missed question, review, B entry and answer jump',()=>{
 const t=fixture();assert.match(t.html(),/动脉粥样硬化/);
 for(const a of ['mask','reveal:0','mask','section-deck','flip','remember:0','resume-read','section-quiz','choose:1','confirm'])t.invoke(a);
 assert.match(t.html(),/正确答案/);assert.equal(t.state().records['pathology/0/6-1'].wrong,true);
 t.invoke('read:0:6:0');assert.match(t.html(),/返回练习/);t.invoke('resume');assert.match(t.html(),/正确答案/);
 t.invoke('review');assert.match(t.html(),/错题 4/);t.invoke('mode:b');assert.match(t.html(),/抗菌药物/);t.invoke('jump:3');assert.equal(t.run().i,3);
 assert.deepEqual(Object.keys(t.storage),['study-preview-v2.04']);
});
test('exam answers hidden, grading on submit, avoid overwriting ongoing practice',()=>{
 const t=fixture();t.invoke('exam:2');const r=t.run(),id=r.ids[0],prev=t.state().records[id]?.attempts||0;
 t.invoke('choose:0');assert.equal(t.state().records[id]?.attempts||0,prev);assert.doesNotMatch(t.html(),/查看解析/);
 t.invoke('test:0:6');assert.equal(t.run(),r);t.invoke('close');
 t.invoke('submitExam');t.invoke('accept');assert.equal(t.state().records[id].attempts,prev+1);assert.ok(r.finished)
});
test('no production sync, remote imports, artwork or original storage names in static bundle',()=>{
 for(const name of ['index.html','ui.css','core.js','app.js']){
 assert.doesNotMatch(load(name),/\/api\/|cloud-sync|yaoli-review-v1|patho-review-v1|https?:\/\/|\.webp|localStorage\.clear/);
 }
});

