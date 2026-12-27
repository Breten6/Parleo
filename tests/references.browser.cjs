const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:375,height:812}});
 p.setDefaultTimeout(8000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:8765/#textbook');
 await p.waitForSelector('#references');
 await p.selectOption('#bookUnit','1');await p.selectOption('#bookLesson','3');await p.click('#useLesson');
 assert.equal(await p.locator('#trackList option').count(),8);
 assert.deepEqual(await p.locator('#books a').evaluateAll(as=>as.map(a=>a.hash)),['#page=32','#page=10','#page=1']);
 for(const link of await p.locator('#books a').all()){
   const response=await p.request.get(await link.evaluate(a=>a.href),{headers:{Range:'bytes=0-4'}});
   assert.equal(response.status(),206);
   assert.equal((await response.body()).toString(),'%PDF-');
 }
 await p.selectOption('#trackList','27');
 await p.locator('#originalVideo').evaluate(v=>v.play());
 await p.waitForFunction(()=>document.querySelector('video').currentTime>0.1);
 await p.click('#trackNext');
 assert.equal(await p.inputValue('#trackList'),'28');
 await p.check('#trackLoop');assert(await p.locator('video').evaluate(v=>v.loop));
 await p.selectOption('#trackScope','all');
 assert.equal(await p.locator('#trackList option').count(),188);
 await p.click('#advance');
 assert.match(await p.innerText('#trackName'),/Leçon 4 /);
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);
 console.log('PASS local PDF ranges, original playback, loop, navigation, 188 tracks');
 }finally{await browser.close()}
})();
