const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}}),errors=[],requests=[];
  p.setDefaultTimeout(8500);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('request',r=>{if(/tutor\/reply|\/speech/.test(r.url()))requests.push(r.url())});
  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  const ready=()=>p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current()&&window.courseUI&&window.courseLessons?.length);
  await ready();
  const send=async q=>{
   await p.click('#fresh');await p.fill('#ask',q);await p.click('#submitChat');
   await p.click('.tutorTool');
  };
  const fit=async name=>{
   for(const width of [320,375,390,430,768,1280,1440]){
    await p.setViewportSize({width,height:844});
    assert(await p.evaluate(()=>$('recallSession').scrollWidth<=$('recallSession').clientWidth+1),name+' '+width);
    if((width===390||width===1280)&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+width+'.png'});
   }
   await p.setViewportSize({width:390,height:844});
  };
  const assembled=await p.evaluate(async()=>{
   const keys=courseLessons.map(courseEngine.id);
   const rows=await (await fetch('/tutor/course-map',{method:'POST',headers:{'Content-Type':'application/json','X-Parleo':'tutor'},body:JSON.stringify({lessons:keys})})).json();
   const scopes=[];
   for(let i=0;i<60;i++){
    const first=4*(1+i%9),lessons=rows.slice(first,first+1+Math.floor(i/9)%4);
    const count=3+i%18,items=courseEngine.paper(lessons,count,i%2===0);
    if(items.length!==count||items.some(q=>!lessons.some(x=>courseEngine.id(x)===q.ref.lesson)||tutorEngine.evaluate(q,q.answer)!=='correct'))scopes.push(i);
   }
   return {size:rows.length,scopes};
  });
  assert.deepEqual(assembled,{size:40,scopes:[]});
  await p.selectOption('#language','zh-CN');
  await p.route('**/tutor/course-map',r=>r.abort(),{times:1});
  await send('我今天只有25分钟，安排一下学习');
  await p.click('#courseRetry');await p.waitForSelector('#beginCourse');await fit('course');
  await p.click('#exploreLesson');await p.locator('.coursePart summary').nth(1).click();
  await p.waitForSelector('.coursePart strong');await fit('map');
  await p.getByRole('button',{name:'查词与收藏'}).first().click();
  await p.waitForSelector('#lookupTitle');await p.keyboard.press('Escape');
  const pos=await p.evaluate(()=>textbook.current());
  await p.click('#previewNext');await p.waitForSelector('#setCurrent');
  assert.deepEqual(await p.evaluate(()=>textbook.current()),pos);
  await p.click('#endPractice');
  await send('考我第一单元前四课，20 道题。');
  await p.waitForSelector('#examOptions');await fit('paper');
  const paper=await p.evaluate(()=>coach.sessions()[0]);
  assert.equal(paper.items.length,20);
  assert.equal(new Set(paper.items.map(x=>x.ref.lesson)).size,4);
  assert(paper.items.every(x=>x.ref.lesson.startsWith('1:')));
  for(const q of paper.items){
   if(q.options)await p.locator('#examOptions button').first().click();
   else {await p.fill('#examInput','zzz');break}
   await p.click('#examNext');
  }
  await p.reload();await ready();
  await p.waitForSelector('#examInput');assert.equal(await p.inputValue('#examInput'),'zzz');
  assert(!await p.isVisible('#hintCard'));
  await p.click('#submitExam');await p.waitForSelector('#examResults');await fit('results');
  await p.click('#practiceExam');await p.click('#finishTutor');await p.click('#endPractice');
  await send('只考最近一周经常错的知识点');
  await p.waitForSelector('#endPractice');assert.match(await p.innerText('#recallSession'),/有效题目数为 0/);
  await p.click('#endPractice');
  await p.evaluate(()=>{
   const now=Date.now();
   learning.recordPractice({type:'practice',id:'misses',title:'Drill',created:now,attempts:[1,2].map(days=>({term:'oiseau',grade:'miss',at:now-days*86400000}))});
  });
  await send('只考最近一周经常错的知识点');
  await p.waitForSelector('#examOptions');
  assert.deepEqual(await p.evaluate(()=>coach.sessions()[0].items.map(q=>q.key)),['oiseau']);
  await p.click('#submitExam');await p.click('#endPractice');
  await send('给我做一次 A1 阶段性考试');
  await p.waitForSelector('#examOptions');
  assert.equal(await p.evaluate(()=>coach.sessions()[0].items.length),10);
  await p.click('#submitExam');await p.click('#endPractice');
  await send('模拟 TCF Canada 的口语第一部分');
  for(let i=0;i<5;i++)await p.click('#oralNext');
  await p.click('#endPractice');
  await p.selectOption('#language','en');
  await send('Plan a 12 minute lesson');
  await p.click('#beginCourse');await p.click('#endPractice');
  const s=await p.evaluate(()=>coach.sessions()[0]);
  assert(s.source.guided&&s.source.minutes===12&&s.items.some(i=>i.stage==='audio'));
  await p.reload();await ready();await p.click('.tutorTool');await p.click('#skipCard');await p.click('#nextCard');
  assert.equal(await p.evaluate(()=>coach.sessions().find(s=>s.source.guided).index),1);
  await p.click('#endPractice');
  await p.evaluate(()=>studyChat.attach('Je m’appelle Ben. J’habite à Paris. Marie a 18 ans.'));
  await p.fill('#ask','Give me listening comprehension questions');await p.click('#submitChat');
  await p.locator('.tutorTool').last().click();await p.waitForSelector('#hearCard');
  assert.deepEqual(await p.evaluate(()=>coach.sessions()[0].items.map(q=>q.answer)),['Ben','Paris','18']);
  await p.click('#endPractice');
  await p.evaluate(()=>{
   const yesterday=Date.now()-86400000;
   const s=tutorEngine.create('old-exam','Self-test',[{key:'venir · nous',prompt:'venir / nous …',answer:'venons',skill:'conjugation'}],{course:true,exam:true},yesterday);
   learning.tutorSave({...s,phase:'done',attempts:[{id:'old-miss',at:yesterday,grade:'grammar',key:s.items[0].key,skill:'conjugation',input:'venez',index:0}]});
  });
  await p.click('#fresh');await p.getByRole('button',{name:/^Independent retest/}).click();
  await p.fill('#examInput','venons');await p.click('#submitExam');await p.waitForSelector('#examResults');
  assert.match(await p.innerText('#examResults'),/1 \/ 1/);
  assert.equal(await p.evaluate(()=>courseEngine.retest(practice.pool().snapshot,bank.snapshot()).length),0);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
