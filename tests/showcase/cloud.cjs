const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 const url=process.argv[2];
 let code;
 try{
  const page=async width=>{
   const p=await b.newPage({viewport:{width,height:850}});
   p.setDefaultTimeout(9000);
   await p.goto(url);
   await p.click('#account');
   return p;
  };
  const a=await page(1366);
  await a.click('#join');
  await a.waitForFunction(()=>document.querySelector('#key').value.length===32);
  code=await a.inputValue('#key');
  await a.click('#access .row button');
  await a.click('#word button:last-child');
  await a.waitForFunction(()=>document.querySelector('#cards').textContent.includes('1'));
  await a.locator('#lessons button').nth(1).click();
  await a.waitForResponse(r=>r.url().endsWith('/api/sync'));
  const p=await page(320);
  await p.fill('#key',code);await p.click('#enter');
  await p.waitForSelector('#access',{state:'hidden'});
  assert.equal(await p.innerText('h1'),'En ville');
  await p.click('#cards');
  assert.equal(await p.innerText('.phrase'),'café');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('PASS two isolated sessions, lesson and word sync');
  await p.click('#account');p.once('dialog',d=>d.accept());
  await p.click('#erase');await p.waitForSelector('#access',{state:'hidden'});
  const res=await a.evaluate(async()=>fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('parleo.sync.v1')},body:'{}'}).then(r=>r.status));
  assert.equal(res,401);code=null;
  console.log('PASS account deletion');
  await a.reload();await a.evaluate(()=>localStorage.clear());await a.reload();
  await a.fill('form input','Why is it un café? Give two short examples.');
  const response=a.waitForResponse(r=>r.url().endsWith('/api/ask'),{timeout:50000});
  await a.click('form button');
  const r=await response;const body=await r.json();
  console.log('AI status',r.status(),body.text?.slice(0,220)||body.error);
  assert.equal(r.status(),200);assert.match(body.text,/caf/i);
  await a.screenshot({path:'private/p0/screens/cloud-live.png',fullPage:true});
 }finally{
  if(code)await fetch(new URL('/api/delete',url),{method:'POST',headers:{Origin:new URL(url).origin,'Content-Type':'application/json',Authorization:'Bearer '+code},body:'{}'}).catch(()=>{});
  await b.close()
 }
})().catch(e=>{console.error(e.message.slice(0,220));process.exitCode=1});
