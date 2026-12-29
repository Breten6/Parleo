const path=require('node:path');
const web=file=>require(path.resolve(process.argv[2],'web',file));
const {phraseRequest,teachingTool}=web('intents.js');
const {locator}=web('grounding.js');
const {recent}=web('teacher-core.js');
const now=new Date(2026,5,14,15);
const library=Object.fromEntries(['todayA','todayD','priorA','priorD'].map((id,i)=>[id,{
 id,type:i%2?'dialogue':'article',lines:[['Test']],created:+new Date(2026,5,i>1?13:14,10+i)
}]));
function probe({group,q,prior}){
 if(group==='commands')return teachingTool(q)||'-';
 if(group==='location'){
  const r=locator(q);
  return r?(r.work?r.pdf?'q':'w':r.pdf?'p':'s')+r.page:'-';
 }
 if(group==='memory')return recent(q,library,now)?.id||'-';
 const thread={messages:prior?[{id:'p',prompt:prior,answer:{word:prior}}]:[]};
 return phraseRequest(q,thread,{},'p')?.text||'-';
}
const rows=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
for(const row of rows){
 const t=performance.now();
 try{row.actual=probe(row)}catch{row.actual='ERROR'}
 row.ms=performance.now()-t;
}
console.log(JSON.stringify(rows));
