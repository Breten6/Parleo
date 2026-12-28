// Only use the disposable account server. Exercise the real local writing route.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(10000);
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.url().endsWith('/tutor/reply'))requests.push(r.postDataJSON())});
  await p.goto('http://127.0.0.1:'+(process.env.QA_PORT||18766)+'/#chat');
  await p.fill('[name=name]','owner');
  await p.fill('[name=password]','disposable-test');
  await p.click('form button');
  await p.waitForFunction(()=>document.getElementById('scope')?.options.length>1);
  await p.selectOption('#language','zh-CN');
  await p.click('#fresh');
  await p.click('#chooseScope');
  await p.locator('.scopeFooter button').first().click();
  await p.check('#pick-u1');
  await p.click('#applyScope');
  const answer=p.locator('#thread .bodyText');
  const expected='1. J’aime lire. 2. J’aime la danse. 3. J’aime prendre des photos.';
  const check=async()=>{
   await p.waitForFunction(()=>document.querySelector('#thread')?.innerText.includes('prendre des photos.'));
   assert.equal((await answer.last().innerText()).replace(/\s+/g,' ').trim(),expected);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  };
  for(const q of ['写句子：« 我喜欢阅读» « 我喜欢舞蹈» 拍照','就最简单的« 我喜欢阅读» « 我喜欢舞蹈» « 我喜欢拍照»']){
   const count=await answer.count();
   await p.fill('#ask',q);
   await p.press('#ask','Enter');
   await p.waitForFunction(n=>document.querySelectorAll('#thread .bodyText').length>n&&!$('submitChat').disabled,count);
   await check();
  }
  assert.equal(requests.length,2);
  assert.equal(requests[1].turns.length,1);
  assert.equal(requests[1].detailed,false);
  if(process.env.SCREENS)await p.screenshot({path:'private/p0/screens/writing.png'});
  await p.reload();
  await check();
  await p.route('**/tutor/reply',r=>r.fulfill({status:409,json:{detail:'Repeated tutor response'}}));
  await p.fill('#ask','再举个例子');
  await p.press('#ask','Enter');
  await p.waitForFunction(()=>$('warning')?.textContent.includes('重复回答'));
  assert.equal(await p.inputValue('#ask'),'再举个例子');
  assert.deepEqual(errors,[]);
  console.log('Mobile sentence writing, reload, blocked repetition and draft recovery passed.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
