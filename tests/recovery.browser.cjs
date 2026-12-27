const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500);
 const origin='http://127.0.0.1:8765/';
 const story={lines:[['Bonjour à tous !','大家好！']],attempts:1,metrics:{total:3,hits:0,coverage:0,known_forms:[],unknown_forms:[],missing_targets:[]}};
 let n=0,paused=false;
 await p.route('**/listening',async r=>{
  const data=r.request().postDataJSON();n++;
  if(n===1)await p.click('#pauseDraft');
  if(n===2||n===3)assert.equal(data.previous.length,1);
  if(n===5){paused=true;return}
  await r.fulfill({json:{...story,status:[1,4].includes(n)?'continue':'ready'}});
 });
 await p.goto(origin+'#listen');
 await p.waitForFunction(()=>window.currentLessonTerms?.length);
 await p.fill('#storyTopic','Synthetic test');await p.selectOption('#storySize','extended');
 await p.click('#composeNow');await p.waitForSelector('#resumeDraft');
 const original=await p.evaluate(()=>read('longDraft').data.scope);
 await p.click('[href="#textbook"]');await p.click('#advance');await p.click('[href="#listen"]');
 assert.notDeepEqual(await p.evaluate(()=>textbook.current()),original);
 await p.evaluate(()=>{
  const save=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k==='parleo.learning')throw Error('quota');save.call(this,k,v)};
 });
 await p.click('#resumeDraft');await p.waitForFunction(()=>!$('storyFields').disabled);
 assert.ok(await p.evaluate(()=>read('longDraft').result.lines.length));
 await p.reload();await p.click('#resumeDraft');await p.waitForFunction(()=>!!read('learning')?.latest);
 assert.deepEqual(await p.evaluate(()=>read('learning').results[read('learning').latest].scope),original);
 assert.equal(await p.evaluate(()=>read('longDraft')),null);
 await p.click('[href="#chat"]');await p.fill('#ask','写一篇1000词的文章');await p.press('#ask','Enter');
 await p.waitForFunction(()=>read('learning').threads[0]?.messages[0]?.draft?.lines.length);
 const id=await p.evaluate(()=>read('learning').threads[0].messages[0].id);
 await p.reload();await p.waitForSelector('#thread button');await p.locator('#thread button').last().click();
 await p.waitForFunction(id=>!!read('learning').results[id],id);
 assert.equal(await p.evaluate(()=>Object.keys(read('learning').results).length),2);
 assert.ok(paused);
 await p.fill('#ask','写一篇500个单词的文章');await p.press('#ask','Enter');
 await p.waitForSelector('dialog[open]');assert.equal(n,6);await p.keyboard.press('Escape');
 await p.route('**/reader/ipa',r=>r.fulfill({json:{value:'ipa'}}));
 await p.route('**/reader/translation',async r=>{
  const text=r.request().postDataJSON().text;
  if(text==='Bonjour')await new Promise(done=>setTimeout(done,500));
  await r.fulfill({json:{value:text}});
 });
 await p.click('[href="#read"]');
 for(const text of ['Bonjour','Salut']){await p.fill('#sourceText',text);await p.click('#readNow')}
 await p.waitForTimeout(700);
 assert.deepEqual(await p.evaluate(()=>Object.values(read('learning').results).filter(r=>r.type==='read').map(r=>r.word)),['Salut']);
 const blocked=await browser.newPage();
 blocked.on('pageerror',e=>errors.push(e.stack||e.message));
 await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('denied')}}));
 await blocked.goto(origin+'#chat');await blocked.fill('#ask','Bonjour');await blocked.click('#submitChat');
 await blocked.waitForSelector('#warning:not(:empty)');assert.equal(await blocked.inputValue('#ask'),'Bonjour');
 assert.deepEqual(errors,[]);
 console.log('PASS archive failure, immutable scope, chat draft, length, concurrent reads, denied storage');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
