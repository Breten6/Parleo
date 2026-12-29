const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}}),errors=[],requests=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  const ready=()=>p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current()&&window.currentLessonTerms);
  await ready();
  await p.route('**/tutor/reply',r=>{
   requests.push(r.request().postDataJSON());
   return r.fulfill({json:{text:'Voici un exemple.'}});
  });
  async function send(prompt){
   const n=await p.locator('#thread .answer').count();
   await p.fill('#ask',prompt);await p.click('#submitChat');
   await p.waitForFunction(i=>document.querySelectorAll('#thread .answer').length>i,n);
   return p.locator('#thread .answer').last().innerText();
  }
  await p.selectOption('#language','zh-CN');
  await p.evaluate(()=>bank.importTerms(['école','rouge']));
  await send('我经常去健身房怎么说？');await send('我经常去电影院怎么说？');
  await p.click('#fresh');
  await p.waitForSelector('.suggestion:has-text("今日学习计划")');
  const text=await send('我今天应该复习什么？');
  assert.match(text,/30 天内/);assert.match(text,/词库/);
  await p.click('.tutorTool');
  await p.waitForSelector('#startStudyPlan');
  for(const width of [320,390,1280]){
   await p.setViewportSize({width,height:844});
   assert(await p.evaluate(()=>$('recallSession').scrollWidth<=$('recallSession').clientWidth+1));
   if(width===390&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/journey.png'});
  }
  await p.click('#inspectMemory');await p.uncheck('#chatInPlan');await p.click('#recallSession form button.primary');
  await p.reload();await ready();await p.click('.tutorTool');
  assert.doesNotMatch(await p.innerText('.studySteps'),/30 天内/);
  await p.click('#startStudyPlan');await p.waitForSelector('#recall');
  const session=await p.evaluate(()=>coach.sessions()[0]);
  assert(session.source.daily);
  await p.fill('#recall',session.items[0].answer);await p.click('#checkCard');
  await p.click('#endPractice');await p.reload();await ready();await p.click('.tutorTool');
  await p.waitForSelector('#nextCard');
  assert.equal(await p.evaluate(()=>coach.sessions()[0].id),session.id);
  assert.deepEqual(await p.evaluate(()=>bank.mastered()),[]);
  await p.click('#endPractice');
  assert.equal(requests.length,0);
  await send('请详细说明法语里如何表达愿望');
  assert.deepEqual(requests[0].turns||[],[]);
  await send('换个话题，法语的重读人称代词有什么用？');
  assert.equal(requests.length,2);
  assert.deepEqual(requests[1].turns||[],[]);
  await send('再举一个不同的例子');
  assert.equal(requests[2].turns.length,1);
  await p.evaluate(()=>{
   const at=Date.now()-86400000;
   learning.recordPractice({type:'practice',id:'older',title:'Practice',created:at,attempts:[{term:'fenêtre',grade:'accent',at}]});
  });
  await p.click('#fresh');
  const weak=await send('我哪里还薄弱？');
  assert.match(weak,/fenêtre/);
  assert.doesNotMatch(weak,/当前课|来自词库/);
  await p.click('.tutorTool');await p.click('#startStudyPlan');
  await p.fill('#recall','fenêtre');await p.click('#checkCard');await p.click('#nextCard');await p.click('#endPractice');
  assert.doesNotMatch(await send('只练错题'),/fenêtre/);
  assert.equal(requests.length,3);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
