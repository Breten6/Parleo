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
  await p.evaluate(()=>bank.importTerms([...window.currentLessonTerms,"s'appeler","garage","âge","aller"]));
  await go('library');
  assert.ok((await p.locator('#bankRows button').first().boundingBox()).y<610);
  await p.click('#wordOptions summary');await p.selectOption('#bankRange','lesson');
  await p.click('#wordOptions summary');await p.fill('#bankSearch','AGE');
  assert.equal(await p.locator('#bankRows button[lang=fr]').first().innerText(),'âge');
  assert.match(await p.innerText('#duePractice'),/· 1$/);
  await shot('filter');
  await p.click('#duePractice');
  assert.equal(await p.innerText('#recallSession .face'),'âge');
  assert.match(await p.innerText('#recallSession'),/0 \/ 1/);await p.click('#endPractice');
  await p.fill('#bankSearch','vais');assert.equal(await p.locator('#bankRows button[lang=fr]').first().innerText(),'aller');
  await go('textbook');
  for(const [key,n] of [['current',32],['fresh',31],['repeated',1],['all',84],['custom',2]]){
   await p.selectOption('#chapterScope',key);
   if(key==='custom')await p.fill('#customRange','âge, café');
   await p.click('#hearChapter');await p.waitForSelector('#listeningScope');
   assert.ok((await p.innerText('#listeningScope')).includes('· '+n+' '),await p.innerText('#listeningScope'));
   await p.fill('#storyTopic','A1');
   await p.route('**/listening',route=>route.fulfill({status:429,json:{}}));
   const sent=p.waitForRequest(r=>r.url().endsWith('/listening'));
   await p.click('#composeNow');assert.equal((await sent).postDataJSON().chapter.split(', ').length,n);
   await go('textbook');
  }
  await p.evaluate(()=>{
    const db=read('learning')||{results:{}},id='long';
    db.threads=[{id,messages:Array.from({length:90},(_,i)=>({id:'turn'+i,prompt:'Q'+i,answer:{text:'Bonjour. '.repeat(160)}}))}];
    db.active=id;save('learning',db);
  });
  await go('today');await p.reload();await p.waitForSelector('#quickStart');await go('chat');
  await p.waitForFunction(()=>$('thread').scrollTop>1000&&$('thread').scrollHeight-$('thread').clientHeight-$('thread').scrollTop<5);
  await p.evaluate(()=>$('thread').scrollTop=344);await p.waitForSelector('#latestReply');
  await go('today');await go('chat');
  assert.ok(Math.abs((await p.evaluate(()=>$('thread').scrollTop))-344)<3);
  await p.setViewportSize({width:1280,height:800});await shot('longchat');
  assert.deepEqual(errors,[]);
  console.log('PASS selection');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
