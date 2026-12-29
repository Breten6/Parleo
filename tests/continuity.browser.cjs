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
  const send=async text=>{await p.fill('#ask',text);await p.click('#submitChat')};
  await shot('plan');
  await p.click('#startToday');
  assert.match(await p.innerText('#recallSession'),/1 \/ 5/);
  for(let i=0;i<5;i++){await p.click('#skipCard');await p.click('#nextCard')}
  assert.match(await p.innerText('#recallSession'),/Ungraded 5/);
  await p.click('#endPractice');
  await go('chat');await send('考我一下 aller 的变位，一次一道题。');
  await p.click('.launchPractice');
  await p.fill('#recall','vas');await p.click('#checkCard');
  assert.match(await p.innerText('#recallSession'),/je vais/);
  await shot('error');
  await p.click('#nextCard');await p.click('#hintCard');
  await p.fill('#recall','vas');await p.click('#checkCard');await p.click('#nextCard');
  await p.click('#endPractice');await go('today');
  await p.waitForFunction(()=>{const d=read('learning');return coach.sessions().every(r=>d.sync?.hashes['result:'+r.id])});
  await p.click('#settingsButton');await p.click('#createInvite');
  await p.waitForSelector('#inviteLink');const link=await p.inputValue('#inviteLink');
  await p.keyboard.press('Escape');await p.click('#preferences > button:first-of-type');
  await p.waitForSelector('[name=name]');
  await p.goto(link);await p.fill('[name=name]','learnerB');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForSelector('#teacherWelcome');
  assert.equal(await p.locator('#teacherWelcome').getByText('Resume practice').count(),0);
  await go('today');await p.waitForSelector('#startToday');
  assert.equal(await p.evaluate(()=>coach.sessions().length),0);
  const fresh=await browser.newPage({viewport:{width:1280,height:820}});
  await fresh.goto(url);await fresh.fill('[name=name]','owner');await fresh.fill('[name=password]','disposable-test');await fresh.click('form button');
  await fresh.click('[id^="resume-"]',{timeout:7000});
  assert.match(await fresh.innerText('#recallSession'),/3 \/ 8/);
  for(const a of ['va','allons','allez','vont','vais','vas']){
   await fresh.fill('#recall',a);await fresh.click('#checkCard');await fresh.click('#nextCard')
  }
  assert.match(await fresh.innerText('#recallSession'),/4 \/ 6/);
  assert.equal(await fresh.evaluate(()=>tutorEngine.schedule(coach.sessions(),Date.now()+86400000).some(q=>q.key==='aller · je'&&q.reason==='error')),true);
  assert.equal(await fresh.evaluate(()=>coach.history().find(g=>g.key==='aller · je').errors),1);
  await fresh.screenshot({path:'private/screens/summary.png'});
  await fresh.click('#endPractice');await fresh.click('#openGrammar');await fresh.fill('#recallSession input','possess');
  await fresh.click('#recallSession summary');await fresh.screenshot({path:'private/screens/grammar.png'});
  await fresh.close()
  assert.deepEqual(errors,[]);
  console.log('PASS continuity');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
