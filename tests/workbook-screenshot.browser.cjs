// Private local renders are provided by the operator, never stored in Git.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[],calls=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),new URL(r.url()).pathname)});
  p.setDefaultTimeout(18000);
  await p.goto('http://127.0.0.1:'+process.env.QA_PORT+'/#chat');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  await p.selectOption('#language','zh-CN');await p.click('#fresh');
  await p.route('**/tutor/reply',r=>{calls.push(r.request().postDataJSON().kind);return r.abort()});
  const upload=async(file,n)=>{
   const t=Date.now();
   await p.setInputFiles('#chatFiles',process.env.PARLEO_SHOTS+'/'+file);
   await p.click('#submitChat');
   await p.locator('#thread .matchedPage').nth(n).waitFor();
   console.log(file,'matched in',Date.now()-t,'ms');
   return p.locator('#thread .workbookGuide[open]').nth(n);
  };
  const a=await upload('page12.webp',0);
  const text=await a.innerText();
  await p.waitForTimeout(300);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/solution.png'});
  assert.ok(await p.evaluate(()=>document.querySelector('.matchedPage').getBoundingClientRect().top>=document.querySelector('#thread').getBoundingClientRect().top-1));
  for(const re of [/中文翻译/,/prénom/,/Berne/,/Nationalité — non indiquée/,/Nationalité — suisse/,/重点词汇/,/pen pal/,/Il est aussi étudiant/])assert.match(text,re);
  assert.doesNotMatch(text,/Supprimer|Répondre|OCR/);
  // The full screenshot also includes exercise 3. A request limited
  // to 1–2 must still exclude it (workbook-review.browser.cjs).
  assert.match(text,/第 3 题[\s\S]*Amélie Morin/);
  assert.equal(await a.locator('button.workbookClip').count(),3);
  assert.equal(await a.locator('table').count(),3);
  assert.equal(await a.locator('table').first().locator('tr').count(),14);
  assert.deepEqual(await a.locator('a').evaluateAll(ls=>ls.map(a=>a.hash)),['#page=1','#page=2']);
  await p.locator('.sentImages img').first().click();
  await p.waitForFunction(()=>document.querySelector('.chatViewer img')?.naturalHeight===1700);
  await p.keyboard.press('Escape');
  await p.reload();await a.waitFor();
  for(const width of [320,390,1280]){
   await p.setViewportSize({width,height:840});
   await a.locator('table').first().evaluate(t=>t.scrollIntoView({block:'center'}));
   await p.waitForTimeout(350);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/guide-'+width+'.png'});
  }
  await p.selectOption('#language','en');
  const a2=await upload('page10.png',1);
  assert.match(await a2.innerText(),/Your|How old are you/);
  assert.match(await a2.innerText(),/Austrian/);
  assert.equal(await p.evaluate(()=>textbook.current().number),'3');
  assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);
  console.log('PASS local workbook screenshots, bilingual answers, key links, thumbnail and reload');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
