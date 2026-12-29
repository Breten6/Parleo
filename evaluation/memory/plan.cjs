// Exercise the installed planner through the real browser with a disposable profile.
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage();
  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  const ready=()=>p.waitForFunction(()=>window.coach&&textbook.current()&&window.currentLessonTerms);
  await ready();
  const scores=await p.evaluate(()=>{
   const now=Date.now(),day=86400000;
   const db=read('learning')||{results:{},threads:[]};
   function attempt(key,id,ago,grade='spelling',retry=false){
    const at=now-ago*day;
    const s=tutorEngine.create(id,key,[{key,skill:'spelling',answer:key,prompt:'Write in French'}],{},at);
    s.attempts=[{key,index:0,at,id,grade,skill:'spelling',input:'?',answer:key,retry}];s.phase='done';
    db.results[id]=s;
   }
   attempt('rideau','r1',5);attempt('rideau','r2',2);
   attempt('affiche','a',0);attempt('affiche','a2',0,'correct',true);
   attempt('médecin','m',5);attempt('médecin','m2',0,'correct');
   attempt('cinéma','c',1,'correct');
   attempt('caché','secret',3);db.results.secret.source.exam=true;db.results.secret.phase='asking';
   db.threads.push({id:'practice-chat',started:now-1000,messages:[1,2].map(i=>({id:'look'+i,prompt:'badge',created:now-50,answer:{word:'badge'}}))});
   save('learning',db);
   save('wordBank',[['fleur','revise'],['prune','master'],['rideau','studied'],['médecin','studied']]);
   const plan=()=>coach.tool('plan',null,'en').text;
   const terms=window.currentLessonTerms;window.currentLessonTerms=['prune','nuage','rideau'];
   const out=plan();
   const pos=textbook.current();
   console.log(out);
   const result={bank:/fleur/.test(out),lesson:out.includes('U'+pos.unit)&&out.includes('L'+pos.number)&&out.includes('nuage'),
    lookup:/badge/.test(out)&&/chat/i.test(out),pattern:/rideau/.test(out)&&/2 days/i.test(out),
    exam:!out.includes('caché'),master:!out.includes('prune'),unique:(out.match(/rideau/g)||[]).length===1,
    retention:out.includes('cinéma'),recovery:!out.includes('médecin'),retry:out.includes('affiche')};
   learning.forgetTutor('r1');learning.forgetTutor('r2');
   result.deletion=result.pattern&&!/2 days/i.test(plan());
   learning.forgetTutor('secret');
   window.currentLessonTerms=terms;
   return result;
  });
  await p.reload();await ready();
  scores.restart=await p.evaluate(()=>coach.tool('plan',null,'en').text.includes('badge'));
  console.log(JSON.stringify(scores));
  if(!Object.values(scores).every(Boolean))process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
