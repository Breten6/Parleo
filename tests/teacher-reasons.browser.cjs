const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}), errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(9000);
  await page.goto('http://127.0.0.1:18766/');
  await page.fill('[name=name]','owner');await page.fill('[name=password]','disposable-test');
  await page.click('form button');
  const ready=()=>page.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current()&&window.currentLessonTerms);
  await ready();
  const answers=page.locator('#thread .answer');
  const ask=async(prompt,expected)=>{
   const count=await answers.count();
   await page.fill('#ask',prompt);
   await page.click('#submitChat');
   await answers.nth(count).waitFor();
   assert.match(await answers.nth(count).innerText(),expected);
  };
  // A slow language save must not make the next reply use the old language.
  let resume;
  const hold=new Promise(resolve=>{resume=resolve});
  await page.route('**/learner/language',async route=>{
   if(route.request().method()==='PUT')await hold;
   await route.continue();
  });
  await page.selectOption('#language','zh-CN');
  assert.equal(await page.getAttribute('html','lang'),'zh-CN');
  await ask('请改错并解释：Nous lit le journal.',/Nous lisons le journal\.[\s\S]*第一人称复数/);
  resume();
  await page.waitForFunction(()=>!document.querySelector('#language').disabled);
  await page.unroute('**/learner/language');
  await ask('为什么？',/lire[\s\S]*lisons/);
  await ask('纠错：Je écoute une chanson.',/J’écoute une chanson\.[\s\S]*省音/);
  await page.reload();await ready();
  await answers.last().waitFor();
  await ask('为什么要省音？',/écoute[\s\S]*元音/);
  await page.selectOption('#language','en');
  await ask('Correct: Elle a deux cheval.',/Elle a deux chevaux\.[\s\S]*plural/);
  for(const width of [320,390,1280]){
   await page.setViewportSize({width,height:844});
   await answers.last().scrollIntoViewIfNeeded();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
    [...document.querySelectorAll('#thread .answer')].every(el=>el.scrollWidth<=el.clientWidth+2)));
   if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/reasons-'+width+'.png'});
  }
  await page.waitForFunction(()=>!document.querySelector('#language').disabled);
  await page.route('**/learner/language',r=>r.fulfill({status:503,body:'offline'}));
  const alert=page.waitForEvent('dialog');
  await page.selectOption('#language','zh-CN');
  const dialog=await alert;
  assert.match(dialog.message(),/not saved/);
  await dialog.dismiss();
  await page.waitForFunction(()=>!document.querySelector('#language').disabled);
  assert.equal(await page.getAttribute('html','lang'),'en');
  assert.equal(await page.inputValue('#language'),'en');
  assert.deepEqual(errors,[]);
  assert.deepEqual(await page.evaluate(()=>bank.mastered()),[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
