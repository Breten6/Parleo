// Run against the disposable account server with operator-provided local images.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[],calls=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(18000);
  const base='http://127.0.0.1:'+process.env.QA_PORT;
  assert.equal((await p.request.get(base+'/tutor/workbook-clip/3-1-q.jpg')).status(),401);
  await p.goto(base+'/#chat');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  await p.selectOption('#language','zh-CN');
  await p.route('**/tutor/reply',r=>{calls.push(r.request().postDataJSON().kind);return r.abort()});
  for(const [page,ids,width,split] of [[3,[1,2,3],320],[41,[1,2,3],375],[46,[1],390],[47,[2],430],[49,[2],768],[53,[4,5,6],1280,5],[70,[7,8,9],1440,8],[93,[4],390]]){
   await p.setViewportSize({width,height:844});
   await p.click('#fresh');
   const t=Date.now();
   const file='p-'+String(page+3).padStart(2,'0')+'.jpg';
   await p.setInputFiles('#chatFiles',process.env.PARLEO_SHOTS+'/'+file);
   if(ids[0]===2)await p.fill('#ask','帮我完成第2题');
   await p.click('#submitChat');
   const a=p.locator('#thread .workbookGuide[open]');
   await a.waitFor();
   assert.equal(await p.locator('#thread .matchedPage').innerText(),'匹配练习册第 '+page+' 页 · 第 '+ids.join('、')+' 题');
   const text=await a.innerText();
   assert.match(text,/重点词汇/);
   if(page===47){assert.match(text,/1b · 2a · 3e/);assert.doesNotMatch(text,/Il faut prendre/)}
   if(page===49)assert.match(text,/Il faut prendre/);
   if(page===93)assert.match(text,/参考示例/);
   assert.equal(await a.locator('.workbookClip').count(),ids.length);
   assert.equal(await a.locator('img').count(),0);
   await a.locator('.workbookClip').nth(ids.indexOf(split||ids[0])).click();
   await p.waitForFunction(n=>{
    const imgs=[...document.querySelectorAll('#thread .workbookKey img')];
    return imgs.length===n&&imgs.every(i=>i.naturalHeight);
   },split?2:1);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(page===93){
    await p.reload();await a.waitFor();
    await p.locator('#thread summary').first().click();
    await p.locator('#thread .workbookClip').first().click();
    await p.waitForFunction(()=>document.querySelector('#thread .workbookImages img')?.naturalHeight>0);
    await a.evaluate(el=>el.scrollIntoView({block:'start'}));
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/final-exercise.png'});
   }
   console.log('PASS',page,ids,width,Date.now()-t,'ms');
  }
  await p.click('#fresh');
  await p.setInputFiles('#chatFiles',process.env.PARLEO_SHOTS+'/p-06.jpg');
  await p.fill('#ask','第12题');await p.click('#submitChat');
  await p.locator('#thread .answer').filter({hasText:'无法核对'}).waitFor();
  assert.equal(await p.locator('.workbookKey').count(),0);
  await p.click('#fresh');await p.check('#only');
  await p.setInputFiles('#chatFiles',process.env.PARLEO_SHOTS+'/p-06.jpg');
  await p.fill('#ask','第2题不要答案');await p.click('#submitChat');
  await p.locator('#thread .matchedPage').waitFor();
  assert.equal(await p.locator('#thread .workbookKey[open]').count(),0);
  assert.equal(await p.locator('#thread .workbookGuide').count(),0);
  assert.equal(await p.evaluate(()=>textbook.current().number),'3');
  assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
