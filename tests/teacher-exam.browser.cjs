const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1280,height:840}}),errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});

  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());

  await p.click('.teacherNav summary');await p.click('[data-nav="exam"]');
  await p.waitForSelector('#examOptions');
  await p.getByRole('button',{name:'elles',exact:true}).click();
  await p.click('#examNext');
  await p.reload();await p.waitForSelector('#examOptions');
  assert.match(await p.innerText('#recallSession'),/2 \/ 10/);
  await p.keyboard.press('Escape');assert(await p.isVisible('#examOptions'));
  await p.evaluate(()=>{
   studyChat.side('test');studyChat.attach('test');$('ask').value='give me a hint';$('submitChat').click();
   const r=document.createRange();r.selectNodeContents(document.querySelector('#recallSession h2'));
   const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
  });
  for(const el of ['#sideChat','#chatQuote','#selectionBar','#thread .bubble','#hintCard'])assert(!await p.isVisible(el),el);
  assert.equal(await p.evaluate(()=>coach.sessions()[0].attempts.length),0);
  await p.evaluate(()=>$('ask').value='');
  await p.getByRole('button',{name:'sommes',exact:true}).click();
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/assessment.png'});
  await p.click('#submitExam');await p.waitForSelector('#examResults');
  assert.match(await p.innerText('#examResults'),/1 \/ 10/);
  assert.deepEqual(await p.evaluate(()=>coach.sessions()[0].attempts.map(a=>a.grade)),['grammar','correct',...Array(8).fill('skip')]);
  assert.equal(await p.evaluate(()=>coach.history().find(x=>x.key==='Pronouns').errors),1);
  await p.locator('#recallSession summary').first().click();
  await p.locator('#recallSession details').first().getByText('Ask teacher').click();
  assert.match(await p.innerText('#sideChat blockquote'),/elles → ils/);
  await p.click('#sideChat>div:first-child button:last-child');await p.click('#endPractice');
  await p.reload();await p.waitForSelector('#ask');assert(!await p.isVisible('#recallSession'));

  await p.fill('#ask','What was my last exam score?');await p.click('#submitChat');
  const receipt=p.locator('#thread .answer').last();
  await receipt.getByText('Open original').waitFor();
  assert.match(await receipt.innerText(),/Independent 1 .*Incorrect 1 .*Ungraded 8/);
  await receipt.getByText('Open original').click();
  await p.waitForSelector('#examResults');
  assert.match(await p.innerText('#examResults'),/1 \/ 10/);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
