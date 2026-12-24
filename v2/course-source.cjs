const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
module.exports = function source(){
  const w = Object.create(null);
  for(const folder of ['pathology','yaoli','zhenduan','yufang','language']){
    const html=read(folder+'/index.html');
    for(const [,file] of html.matchAll(/script src="(data[-\w]*\.js)\?/g)){
      vm.runInNewContext(read(folder+'/'+file),{window:w},{timeout:1200,contextCodeGeneration: {strings:false, wasm:false}});
    }
  }
  w.EXPERIMENT=JSON.parse(read('jineng/index.html').match(/var QUESTIONS = (\[.*\]);/)[1]);
  return w;
}
