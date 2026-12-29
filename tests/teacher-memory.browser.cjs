const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1280,height:840}}),errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});

  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());

  const calls=[];
  await p.route('**/listening',route=>{
   calls.push(route.request().postDataJSON());
   return route.fulfill({json:{lines:[['Je vais souvent à la salle de sport.','我经常去健身房。'],['Je rentre à la maison.','我回家。']],status:'ready',metrics:{total:13,coverage:0,hits:0}}});
  });
  await p.selectOption('#language','zh-CN');
  async function send(prompt){
   const n=await p.locator('#thread .answer').count();
   await p.fill('#ask',prompt);await p.click('#submitChat');
   await p.waitForFunction(i=>document.querySelectorAll('#thread .answer').length>i,n);
   return p.locator('#thread .answer').last().innerText();
  }
  assert.match(await send('以后解释法语单词的时候，都给我英文意思和 IPA。'),/已记住/);
  await p.reload();await p.waitForSelector('#thread .answer');await p.click('#fresh');
  assert.match(await send('mes 怎么发音'),/my \(before/);
  assert.match(await send('我经常去健身房怎么说？'),/souvent/);
  assert.equal(await p.evaluate(()=>bank.mastered().includes('aller')),false);
  const request='用我最近学过的单词写一篇关于我的日常生活的文章，然后念给我听。';
  await send(request);
  assert.match(calls[0].practice,/salle de sport/);
  await p.reload();await p.waitForSelector('#thread .answer');
  await send('打开今天的文章');
  await p.locator('#thread .answer').last().getByText('打开原文').click();
  await p.locator('dialog[open]').getByText('在阅读中打开').click();
  assert.equal(await p.inputValue('#sourceText'),'Je vais souvent à la salle de sport.\nJe rentre à la maison.');
  await p.click('[href="#listen"]');
  await p.locator('#listen .archive summary').click();
  assert.equal(await p.locator('#listen .archive .record').count(),1);
  await p.evaluate(()=>{
   const original=Object.values(read('learning').results).find(r=>r.type==='article');
   window.openListening({...original,playback:{line:1,pass:1,time:0.25}});
  });
  await p.waitForFunction(()=>lesson?.lines?.length===2&&line===1);
  const before=await p.evaluate(()=>[lesson.data.id,line,pass,mode,lesson.data.playback.time]);
  await p.click('#askTeacher');
  assert.equal(await p.innerText('#sideChat blockquote'),'Je rentre à la maison.');
  await p.click('#sideChat>div:first-child button:last-child');
  assert.deepEqual(await p.evaluate(()=>[lesson.data.id,line,pass,mode,lesson.data.playback.time]),before);
  assert.equal(calls.length,1);

  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
