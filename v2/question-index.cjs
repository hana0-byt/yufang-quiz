// Deferred until the first search so that opening the home screen is cheap.
const fs=require('node:fs'),path=require('node:path');
function build(w){
 const list=[];
 const add=(i,qs,tag)=>qs.forEach(q=>list.push([i,q.id,q.q||q.stem,tag]));
 [w.PHARM,w.PATHO,w.ZHENDUAN].forEach((d,i)=>{
   add(i,d.quiz,'自测');add(i,d.yati?.quiz||[],'押题');
 });
 add(3,w.QUIZ_DATA,'章节题');add(3,w.XUETONG_DATA,'学习通');add(4,w.EXPERIMENT.map((q,id)=>({...q,id})),'实验题');
 for(const l of [...w.EN_LESSONS,...w.JP_LESSONS])l.quiz?.forEach((q,j)=>list.push([5,l.id+'/'+j,q.q,'随堂练习']));
 return list;
}
module.exports=build;
if(require.main===module)fs.writeFileSync(path.join(__dirname,'../questions.js'),'window.studyQuestions='+JSON.stringify(build(require('./course-source.cjs')()))+';\n');
