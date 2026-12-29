const path=require('node:path'),fs=require('node:fs');
const web=name=>require(path.resolve('web',name+'.js'));
const {teachingTool,phraseRequest}=web('intents'),G=web('grounding'),E=web('coach-core');
const course=fs.existsSync('web/course.js')?web('course'):null;
const {lessons,rows}=JSON.parse(fs.readFileSync(0,'utf8'));
function run({q,group,pos,term,streak,age,mode,page}){
 if(group==='reading')return phraseRequest(q,null,{},null)?.text?.replaceAll("'",'’');
 if(group==='key'){
  const r=G.workbookReply(q,page,'en');
  const answer=Object.values(page.exercises).find(row=>r.solutions.split('\n').includes(row.answer)||r.solutions.includes('\n'+row.answer+'\n')||r.solutions.endsWith('\n'+row.answer));
  return answer?[answer.answer,r.reveal]:null;
 }
 if(group==='locator')return [G.locator(q)?.page,...G.exerciseNumbers(q)];
 if(group==='retention'){
  const now=+new Date(2026,8,16,12),day=86400000;
  const attempts=Array.from({length:streak},(_,i)=>({term,grade:'correct',at:now-day*(age+streak-i-1)}));
  if(mode===1)attempts.push({term,at:now,grade:'correct',retry:true});
  if(mode===2)attempts.push({term,at:now,grade:'accent'});
  return E.studyPlan({now,bank:[[term,mode===3?'master':'studied']],snapshot:[{type:'practice',attempts}]}).entries.length>0;
 }
 if(group==='path'){
  if(!course)return null; // Legacy suggestions expose the current lesson only.
  const p=course.path(lessons,pos);
  return p?[p.current.unit,p.current.number,p.next?.title||null]:null;
 }
 const request=course?.request(q,lessons)||{type:teachingTool(q)};
 if(group==='exam')return request.type==='exam'?[request.count||10,request.lessons?.map(x=>x.number)]:null;
 if(group==='budget')return request.type==='plan'?request.minutes||5:null;
 if(group==='boundary')return request.type||null;
 throw Error(group);
}
console.log(JSON.stringify(rows.map(row=>{
 const start=performance.now(),result=run(row);return [result,performance.now()-start];
})));
