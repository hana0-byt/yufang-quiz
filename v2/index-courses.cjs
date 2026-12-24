// Build the cross-course directory from the actual release files, without user state.
const fs=require('node:fs'), path=require('node:path');
function build(w){
 const medical=[w.PHARM,w.PATHO,w.ZHENDUAN].map(d=>d.chapters.map(c=>({
   title:c.title,sub:c.sub,pages:c.pages,tab:c.tab,url:'#/learn?ch='+c.i,
   points:c.sections.map(s=>[s.title,(s.items||[]).map(t=>t.t).join(' ')])
 })));
 const prevention=w.YUFANG_KNOWLEDGE.chapters.map(c=>({
   title:w.QUIZ_CHAPTERS.find(k=>k.i===c.ci).title,url:'#/knowledge?ch='+c.ci,points:c.sections.map(s=>[s.title])
 }));
 const lab=[...new Set(w.EXPERIMENT.map(q=>q.chapter))].map((title,n)=>({title,url:'#chapter-'+n}));
 const languages=[...w.EN_LESSONS,...w.JP_LESSONS,...w.ZH_TRAININGS].map(l=>({
   title:l.title,sub:l.desc||l.intro,url:l.topics?'#/train/'+l.id+'/0':'#/lesson/'+l.id,points:l.topics?.map(t=>[t.t])
 }));
 return [...medical,prevention,lab,languages];
}
module.exports=build;
if(require.main===module){
 const index=build(require('./course-source.cjs')());
 fs.writeFileSync(path.join(__dirname,'../directory.js'),'window.studyDirectory='+JSON.stringify(index)+';\n');
}
