'use strict';
// Translate the six original banks without modifying them or allocating new production IDs.
function catalogue(w) {
  const med = [
    ['病理解剖学','pathology','pulse',w.PATHO],
    ['药理学','yaoli','pill',w.PHARM],
    ['诊断学','zhenduan','scope',w.ZHENDUAN]
  ].map(([name,key,icon,d])=>({name,key,icon,...d}));
  const prevention={name:'预防医学',key:'yufang',icon:'shield',
    chapters:w.QUIZ_CHAPTERS.map(c=>({...c,tab:c.name,sections:w.YUFANG_KNOWLEDGE.chapters.find(k=>k.ci===c.i).sections.map(s=>({...s,items:s.points}))})),
    quiz:w.QUIZ_DATA.map(q=>({...q,ch:q.ci})), extra:w.XUETONG_DATA.map(q=>({...q,ch:null}))};
  const experiments=[...new Set(w.EXPERIMENT.map(q=>q.chapter))];
  const lab={name:'机能实验学',key:'jineng',icon:'flask',chapters:experiments.map((title,k)=>({title,tab:title,i:k+1,sections:[]})),
    quiz:w.EXPERIMENT.map((q,i)=>({...q,id:i,ch:experiments.indexOf(q.chapter)+1}))};
  const languages=[...w.EN_LESSONS,...w.JP_LESSONS,...w.ZH_TRAININGS];
  const lang={name:'日常语言',key:'language',icon:'lang',chapters:[],quiz:[]};
  languages.forEach((l,k)=>{
    const title=l.title,tab=['英语','日语','中文'][Math.floor(k/8)]+' · '+title;
    const sections=[];
    if(l.type==='kana'){
      sections.push({title:'五十音',items:w.KANA.rows.flatMap(row=>row.items.map(a=>({t:a.slice(0,3).join(' · '),d:a[3]})))});
    }
    for(const [type,label] of Object.entries({words:'词汇',phrases:'常用短语',sentences:'常用句',natural:'自然表达',mistakes:'易错表达',grammar:'语法',dialogue:'场景对话',method:'表达技巧'})){
      if(l[type]?.length) sections.push({title:label,items:l[type].map(a=>({t:a[0],d:a.slice(1).join(' · ')}))});
    }
    l.topics?.forEach(t=>sections.push({title:t.t,lead:t.prompt,items:[{t:'表达提纲',d:t.outline.join(' · ')},{t:'完整示范',d:t.model}]}));
    lang.chapters.push({i:k+1,tab,title:tab,intro:l.intro||l.desc,sections});
    l.quiz?.forEach((q,i)=>lang.quiz.push({...q,ch:k+1,id:l.id+'-'+i,explain:q.why}));
  });
  const list=[...med,prevention,lab,lang];
  const questions=new Map(), cards=new Map();
  list.forEach((c,ci)=>{
    c.idx=ci;c.cards=[];
    const card=(ch,key,front,back)=>{const id=c.key+'/'+key;
      const item={id,ch,ci,front,back}; c.cards.push(item);cards.set(id,item)};
    for(const h of c.chapters){
      h.sections.forEach((s,i)=>{
        s.items?.forEach((a,j)=>card(h.i,'k'+h.i+'-'+i+'-'+j,s.title+' · '+a.t,a.d));
        if(s.bullets?.length)card(h.i,'b'+h.i+'-'+i,s.title,s.bullets.join('\n'));
      });
    }
    for(const t of c.comparisons||[])card(t.ch,'c'+t.id,t.title,t.rows.map(r=>r.join(' · ')).join('\n')+(t.note?'\n'+t.note:''));
    for(const t of c.recall||[])card(t.ch,'q'+t.id,t.q,t.a);
    c.banks=[c.quiz,c.yati?.quiz||c.extra||[]].map((rows,b)=>rows.map(raw=>{
      const keys=Object.keys(raw.options);
      const answer=typeof raw.answer==='string'?[...raw.answer].map(k=>keys.indexOf(k)):[].concat(raw.answer);
      const id=c.key+'/'+b+'/'+raw.id;
      if(questions.has(id)||answer.some(x=>!Number.isInteger(x)||x<0||x>=keys.length))throw Error('异常题号 '+id);
      const q={id,ci,b,ch:raw.ch,stem:raw.q||raw.stem,options:Object.values(raw.options),answer,explain:raw.explain||raw.explanation||'',
        type:raw.type||(answer.length>1?'multi':'single'),kp:raw.kp||raw.chapter||'',ext:raw.ext};
      questions.set(id,q);return id;
    }));
    for(const h of c.chapters){
      h.ids=c.banks[0].filter(id=>questions.get(id).ch===h.i);
      h.deck=c.cards.filter(k=>k.ch===h.i).map(k=>k.id);
    }
  });
  return {list,questions,cards};
}
function mixed(items,rand=Math.random){
  const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy;
}
function correct(q,picked){
  return q.answer.length===picked.length && new Set(picked).size===picked.length && q.answer.every((x,i)=>q.type==='order'?x===picked[i]:picked.includes(x));
}
function record(records,q,picked){
  const prev=records[q.id]||{},good=correct(q,picked);
  const streak=good?(prev.streak||0)+1:0;
  records[q.id]={attempts:(prev.attempts||0)+1,good,streak,wrong:!good||(!!prev.wrong&&streak<2),wasWrong:!!prev.wasWrong||!good};
  return good;
}
function newRun(ids,label,mode='quiz'){
  return {ids:[...ids],i:0,label,mode,picks:{},answers:{},end:mode==='exam'?Date.now()+3600000:null};
}
function grade(run,records,question){
  const id=question.id;
  if(run.mode==='study'||run.answers[id]!==undefined||!run.picks[id]?.length)return;
  run.answers[id]=record(records,question,run.picks[id]);
}
function initial(catalog){
  const {list:c, questions}=catalog, records={};
  // Fictional seed history is deliberately isolated from the production origin.
  const seed=[...c[0].chapters[4].ids.slice(0,7),...c[2].chapters[0].ids.slice(0,3),...c[1].chapters[2].ids.slice(0,6)];
  seed.forEach((id,i)=>{const q=questions.get(id);record(records,q,[1,8,11].includes(i)?[]:q.answer)});
  return {records,stars:[],review:c[0].chapters[5].deck.slice(0,5),known:[],marks:[],pages:{},read:[0,6,0],notes:{},large:false,explain:true,mask:false,
    runs:{b:newRun(c[1].chapters[0].ids.slice(0,10),'抗菌药物')},decks:{},readAt:{},totals:{},prefs:{}};
}
if(typeof module!=='undefined')module.exports={catalogue,correct,record,newRun,grade,initial,mixed};
