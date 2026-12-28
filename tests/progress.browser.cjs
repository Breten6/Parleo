const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:375,height:810}});
 p.setDefaultTimeout(5000);
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 let n=0;
 await p.route('**/listening',async r=>{
   const data=r.request().postDataJSON();
   n++;
   assert(data.chapter.includes('bonjour'));
   assert.equal(data.known,'');
   assert.equal(data.extended,true);
   assert.equal(data.coverage,0);
   if(n===1)await p.click('#pauseDraft');
   else assert.equal(data.previous.length,1);
   await r.fulfill({json:{status:n===1?'continue':'needs_revision',metrics:{total:n===1?100:1010,
     coverage:0,unknown_forms:['bonjour'],hits:0,missing_targets:['café']},
     attempts:1,lines:[['Bonjour !','你好！']]}});
 });
 await p.goto('http://127.0.0.1:8765/#library');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>locale==='zh-CN');
 await p.click('#wordOptions summary');await p.click('[data-filter=courseScope]');
 async function countAll(){
  const rows=p.locator('#bankRows select');
  while(await p.isVisible('#moreWords')){
   const before=await rows.count();await p.click('#moreWords');
   assert.ok(await rows.count()>before);
  }
  const total=await rows.count();
  assert.equal(total,await p.evaluate(()=>new Set(words([...chapterTermsSet].join(' '))).size));
  return total;
 }
 const count=await countAll();
 assert(count>0);
 assert.equal(await p.locator('#bankRows select').first().inputValue(),'unrated');
 await p.click('a[href="#listen"]');
 assert.match(await p.innerText('#chapterLabel'),/Ça va bien/);
 await p.fill('#storyTopic','模拟故事');
 await p.fill('#storyFocus','café');
 await p.selectOption('#storySize','extended');
 await p.click('#composeNow');
 await p.waitForSelector('#resumeDraft');
 await p.reload();await p.selectOption('#language','zh-CN');
 await p.click('#resumeDraft');
 await p.waitForSelector('#useDraft');
 assert.match(await p.innerText('#storyMessage'),/缺少 café/);
 assert(await p.isVisible('#player'));
 await p.click('a[href="#textbook"]');await p.click('#advance');
 await p.click('a[href="#library"]');
 await p.click('#wordOptions summary');await p.click("[data-filter=courseScope]");
 assert(await countAll()>count);
 await p.click('a[href="#listen"]');
 assert.match(await p.innerText('#chapterLabel'),/Correspondants/);
 assert.deepEqual(errors,[]);
 console.log('PASS simulated resume, progress sync and failure details');
 }finally{await browser.close()}
})();
