// Run with the disposable account server only.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(8000);
  const url='http://127.0.0.1:'+(process.env.QA_PORT||18766);
  const version=(await (await p.request.get(url+'/health')).json()).version;
  assert.match(version,/^v0\.1\.\d+$/);
  await p.goto(url+'/#chat');
  const badge=p.locator('#buildVersion');
  assert.equal(await badge.innerText(),version);
  await p.fill('[name=name]','owner');
  await p.fill('[name=password]','disposable-test');
  await p.click('form button');
  await p.waitForSelector('#settingsButton');
  assert.equal(await badge.innerText(),version);
  const widths=async()=>{
   for(const width of [320,375,390,430,768,1280,1440]){
    await p.setViewportSize({width,height:844});
    assert.ok(await badge.isVisible());
    assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),String(width));
   }
  };
  await widths();
  await p.fill('#ask','A draft');
  await p.route('**/health',r=>r.fulfill({json:{version:'v0.1.9999'}}));
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await badge.locator('a').waitFor();
  await widths();
  p.once('dialog',d=>d.dismiss());
  await badge.locator('a').click();
  assert.equal(await p.inputValue('#ask'),'A draft');
  console.log('PASS',version,'before and after login, update notice and draft retention');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
