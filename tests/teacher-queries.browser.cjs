// Exercise the real Chat composer and intercept external speech and translation.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(8000);
  const errors=[],speech=[],translations=[],ipa=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  await p.route('**/tutor/reply',r=>{errors.push('Unexpected model call');return r.abort()});
  await p.route('**/reader/speech',r=>{
   speech.push(r.request().postDataJSON().text);
   return r.fulfill({status:503});
  });
  await p.route('**/reader/translation',r=>{
   translations.push(r.request().postDataJSON());
   return r.fulfill({json:{value:'Open the book.'}});
  });
  await p.route('**/reader/ipa',r=>{
   ipa.push(r.request().postDataJSON().text);
   return r.fulfill({json:{value:'u.vʁe lə livʁ'}});
  });
  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  await p.selectOption('#language','zh-CN');await p.click('#fresh');
  const cards=p.locator('#thread .phraseCard');
  async function check(query,target,phonetics,meaning){
   const index=await cards.count(),before=speech.length;
   await p.fill('#ask',query);await p.press('#ask','Enter');
   const card=cards.nth(index);
   assert.equal(await card.locator('strong').first().innerText(),target);
   assert.ok((await card.locator('.phraseIPA').innerText()).includes(phonetics));
   assert.ok((await card.innerText()).includes(meaning));
   assert.equal(speech.length,before);
   const request=p.waitForRequest('**/reader/speech');
   await card.locator('.phrasePlayer button.primary').click();
   assert.equal((await request).postDataJSON().text,target);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  await check('un pronunciation in french','un','œ̃','One');
  await check('trouvez la question meaning in french','trouvez la question','tʁu.ve la kɛs.tjɔ̃','Find the question.');
  await p.reload();await cards.nth(1).waitFor();
  await check('再读一遍','trouvez la question','tʁu.ve la kɛs.tjɔ̃','请找出对应的问题');
  await p.setViewportSize({width:1280,height:840});
  await check('What does ouvrez le livre mean in French?','ouvrez le livre','u.vʁe','Open the book.');
  assert.deepEqual(ipa,['ouvrez le livre']);
  assert.deepEqual(translations,[{text:'ouvrez le livre',target:'en'}]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
