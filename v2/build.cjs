const fs=require('node:fs'), path=require('node:path'), src=require('./course-source.cjs');
const bank=src();
const out=process.argv[2];
if (!out) throw new Error('Usage: node v2/build.cjs /path/to/dist');
const target=path.resolve(out);
fs.mkdirSync(target,{recursive:true});
for (const item of ['index.html','ui.css','app.js','core.js']){
  fs.cpSync(path.join(__dirname,item==='index.html'?'comparison.html':item),path.join(target,item),{recursive:true});
}
// Bundle content only. Do not include old service workers, sessions, sign-in, analytics or sync endpoints.
delete bank.QUIZ_LEGACY_MAP;
fs.writeFileSync(path.join(target,'bank.js'),'window.studyMaterial='+JSON.stringify(bank).replaceAll('<','\\u003c')+';\n');
