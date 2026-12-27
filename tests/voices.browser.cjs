const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:320,height:700}});
 let ready=false, calls=[];
 await p.route('**/reader/voices',r=>r.fulfill({json:{google:ready}}));
 await p.route('**/reader/speech',r=>{const body=r.request().postDataJSON();if(!body.cloud_consent&&body.voice!=='Thomas')return r.fulfill({status:403,headers:{'X-Parleo-Speech':'confirm'}});calls.push(body);return r.fulfill({status:503})});
 await p.route('**/reader/translation',r=>r.fulfill({json:{value:'模拟'}}));
 await p.goto('http://127.0.0.1:8765/#listen');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>locale==='zh-CN');
 const pick=p.locator('#storyVoice select');
 await pick.first().selectOption('fr-CA');
 await pick.last().selectOption('Puck');
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 await p.click('a[href="#read"]');
 const read=async()=>{
 await p.selectOption('#readerMode','thomas');
 assert.equal(await p.locator('#readVoice select').last().inputValue(),'Puck');
 await p.fill('#sourceText','Bonjour');
 await p.click('#readNow');
 };
 await read();
 await p.waitForFunction(()=>$('speech').textContent.includes('尚未配置'));
 ready=true;
 await p.reload();await p.selectOption('#language','zh-CN');
 p.once('dialog',d=>d.dismiss());
 await read();
 await p.waitForFunction(()=>$('speech').textContent.includes('取消'));
 assert.equal(calls.length,0);
 p.once('dialog',d=>d.accept());
 await p.click('#readNow');
 await p.waitForFunction(()=>document.querySelector('#speech').textContent.includes('Google 朗读失败'),null,{timeout:4000});
 assert.equal(calls.length,1);
 assert.equal(calls[0].voice,'fr-CA-Chirp3-HD-Puck');
 console.log('PASS simulated cloud voice');
 }finally{await browser.close()}
})();
