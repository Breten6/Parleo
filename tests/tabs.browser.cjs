const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const context=await browser.newContext();
 const a=await context.newPage(),b=await context.newPage();
 for(const p of [a,b]){
  p.setDefaultTimeout(5000);
  await p.goto('http://127.0.0.1:8765/#chat');
  await p.waitForSelector('#ask');
 }
 const send=async(p,q)=>{
  await p.fill('#ask',q);await p.press('#ask','Enter');
  await p.waitForFunction(q=>Object.values(read('learning').results).some(r=>r.prompt===q),q);
 };
 await send(a,'保存 chat');
 await a.click('[href="#library"]');
 await a.selectOption('#bankRows select','master');
 await send(b,'保存 chien');
 await a.reload();
 assert.deepEqual(await a.evaluate(()=>read('wordBank')),[['chat','master'],['chien','studied']]);
 assert.equal(await a.locator('#library .record').count(),2);
 console.log('PASS two tabs preserve vocabulary and mastery');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
