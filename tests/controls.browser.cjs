const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
 const sample='| Élève | Exemple |\n'+Array(48).fill('élève | <script>window.bad=true</script>'+('é'.repeat(95))).join('\n');
 const reply={lines:[['Un ami arrive demain.','朋友明天到。'],['Bonjour !','你好！']],metrics:{total:5,hits:0,coverage:0,known_forms:[],unknown_forms:[],missing_targets:[]},status:'needs_revision'};
 let requests=0;
 await p.route('**/tutor/reply',r=>r.fulfill({json:{text:sample}}));
 await p.route('**/listening',async r=>{
  requests++;
  assert.equal(r.request().postDataJSON().coverage,95);
  await r.fulfill(requests===1?{status:429}:{json:reply});
 });
 await p.goto('http://127.0.0.1:8765/#chat');
 await p.click('#drawer');await p.waitForSelector('#rail');await p.locator('#rail button').first().click();
 await p.fill('#ask','怎么生成对话？');await p.press('#ask','Enter');
 await p.waitForSelector('#thread table');
 assert.equal(await p.evaluate(()=>Object.keys(read('learning').results).length),0);
 for(const width of [390,1280])for(const language of ['zh-CN','en']){
  await p.setViewportSize({width,height:844});await p.selectOption('#language',language);
  assert.ok(await p.evaluate(()=>{
   const area=$('thread'),field=$('ask').getBoundingClientRect();
   return !window.bad&&document.body.scrollWidth<=innerWidth&&area.scrollHeight>area.clientHeight&&
    field.top>area.getBoundingClientRect().bottom&&field.bottom<=innerHeight;
  }));
 }
 await p.selectOption('#language','zh-CN');
 await p.evaluate(()=>{$('storyLimits').value='strict'});
 await p.fill('#ask','写一篇自由主题文章');
 await p.evaluate(()=>{$('submitChat').click();$('submitChat').click()});
 await p.waitForSelector('#warning:not(:empty)');
 const first=await p.evaluate(()=>read('learning').threads[0].messages.at(-1).id);
 assert.equal(requests,1);
 await p.click('#submitChat');await p.waitForFunction(()=>!!read('learning').results[read('learning').threads[0].messages.at(-1).id]);
 assert.deepEqual(await p.evaluate(()=>Object.keys(read('learning').results)),[first]);
 assert.match(await p.innerText('#thread'),/未达标/);
 await p.getByText('重新生成',{exact:true}).click();
 await p.waitForFunction(()=>Object.keys(read('learning').results).length===2);
 assert.equal(await p.evaluate(()=>Object.values(read('learning').results).at(-1).version),2);
 assert.equal(requests,3);assert.deepEqual(errors,[]);
 console.log('PASS long safe tables, drawer, intent, double submit, strict limits, retry and versions');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
