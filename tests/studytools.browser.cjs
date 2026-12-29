const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const url='http://127.0.0.1:18766/#today';
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(8500);
  const go=async id=>{await p.click('a[href="#'+id+'"]');await p.waitForSelector('#'+id)};
  const shot=async key=>p.screenshot({path:'private/screens/'+key+'.png'});
  await p.goto(url);
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>window.practice&&textbook.current()&&/synced/i.test(document.querySelector('#historySync').textContent));
  await go('chat');await p.click('#fresh');
  const send=async text=>{
   const n=await p.locator('#thread .answer').count();
   await p.fill('#ask',text);await p.click('#submitChat');
   await p.waitForFunction(i=>document.querySelectorAll('#thread .answer').length>i,n);
   return p.locator('#thread .answer').last().innerText();
  };
  await send('考我一下 aller 的变位，一次一道题。');
  await p.click('.launchPractice');await p.fill('#recall','vas');await p.click('#checkCard');await p.click('#nextCard');await p.click('#endPractice');
  await p.click('.launchPractice');assert.match(await p.innerText('#recallSession'),/2 \/ 7/);await p.click('#endPractice');
  await p.reload();await p.waitForSelector('.launchPractice');
  assert.match(await send('继续上一轮练习'),/2 \/ 7/);
  await p.click('.tutorTool');assert.match(await p.innerText('#recallSession'),/tu/);await p.click('#endPractice');
  assert.match(await send('把刚才错的整理出来'),/vas → vais/);
  await shot('tools');await p.locator('.tutorTool').last().click();
  assert.match(await p.innerText('#recallSession'),/1 \/ 1/);await p.click('#endPractice');
  await p.click('#fresh');assert.doesNotMatch(await send('继续上一轮练习'),/aller/);
  await send('模拟考试');await p.click('.tutorTool');assert.match(await p.innerText('#recallSession'),/1 \/ 10/);
  assert.equal(await p.locator('#hintCard').count(),0);
  await p.click('#submitExam');await p.waitForSelector('#examResults');
  await p.click('#endPractice');await p.setViewportSize({width:1280,height:810});await shot('toolsDesktop');
  await p.evaluate(()=>{bank.add(['âge'],'studied');bank.add(['pas'],'revise')});
  assert.match(await send('只使用我目前学过的词汇出题'),/1 题/);
  const calls=[];await p.route('**/tutor/reply',r=>{calls.push(r.request().postDataJSON());return r.fulfill({json:{text:'Quel âge as-tu ?'}})});
  await send('请用苏格拉底式教学引导我');
  await send('je suis 28 ans');
  await send('请直接回答');
  assert.deepEqual(calls.map(x=>x.style),['guided','guided','normal']);
  assert.deepEqual(errors,[]);
  console.log('PASS studytools');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
