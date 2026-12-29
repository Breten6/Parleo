const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 const live=process.env.LIVE==='1';
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.setDefaultTimeout(6000);
 const screen=async name=>p.screenshot({path:'private/p0/screens/'+name+'.png'});
 const done=async()=>p.waitForFunction(()=>!document.querySelector('#submitChat').disabled,null,{timeout:live?240000:8000});
 const send=async s=>{await p.fill('#ask',s);await p.press('#ask','Enter');await done()};
 const result=async()=>p.evaluate(()=>Object.values(read('learning').results).at(-1));
 let busy=false,wait=false;
 if(!live){
  await p.route('**/reader/*',r=>r.fulfill({json:{value:'test'}}));
  await p.route('**/tutor/reply',async r=>{
   if(wait)await new Promise(resolve=>setTimeout(resolve,700));
   if(busy)return r.fulfill({status:429});
   const {kind}=r.request().postDataJSON();
   return r.fulfill({json:kind==='dialogue'?{lines:[['Bonjour !','你好！'],['Salut !','嗨！']],metrics:{total:2,hits:0,coverage:0,known_forms:[]},status:'needs_revision'}:{text:'Bonjour !'}})
  });
 }
 await p.goto('http://127.0.0.1:8765/#chat');
 await p.waitForSelector('#ask');
 await p.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=180;
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1000,180);
  ctx.font='54px Arial';ctx.fillStyle='black';ctx.fillText('Conjuguer habiter au présent.',35,100);
  return new Promise(resolve=>canvas.toBlob(blob=>{
   const data=new DataTransfer();data.items.add(new File([blob],'exercise.png',{type:'image/png'}));
   document.querySelector('#ask').dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,cancelable:true}));resolve();
  }));
 });
 await p.waitForSelector('.chatDraft:not(:has(small)) .chatThumb');
 assert.equal(await p.inputValue('#ask'),'');
 await p.click('.chatDraft .chatThumb');
 assert.match(await p.inputValue('.chatViewer textarea'),/habiter/i);
 await p.keyboard.press('Escape');
 await screen('ocr');
 const prompt='老师让我默写 habiter 的变位，每个人称造一句话。';
 await send(prompt);assert.equal((await result()).prompt,prompt);
 await send('改成疑问句');assert.match((await result()).text,/Est-ce que vous habitez/);
 assert.equal(await p.locator('#thread table').last().locator('tr').count(),7);
 await p.reload();await p.waitForSelector('#thread table');await screen('homework');
 await p.click('#rail .archive summary');await p.locator('#rail .record').first().click();
 assert.equal(await p.locator('dialog table tr').count(),7);
 await p.keyboard.press('Escape');
 for(const width of [390,1280])for(const lang of ['en','zh-CN']){
  await p.setViewportSize({width,height:844});await p.selectOption('#language',lang);
  await p.waitForTimeout(120);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&$('ask').getBoundingClientRect().bottom<=innerHeight&&$('thread').getBoundingClientRect().height>100));
  if(width===390)await screen('mobile-'+lang);
 }
 await p.fill('#ask','Bonjour');
 await p.dispatchEvent('#ask','keydown',{key:'Enter',isComposing:true});
 await p.press('#ask','Shift+Enter');assert.equal(await p.inputValue('#ask'),'Bonjour\n');
 await p.click('#fresh');
 await send('翻译 Bonjour madame.');assert.equal((await result()).type,'read');
 await send('查询 bonjour');assert.equal((await result()).type,'lookup');
 assert.deepEqual(await p.evaluate(()=>bank.all()),[]);
 await send('保存这个词');
 const saved=await p.evaluate(()=>{
  const db=read('learning'),message=db.threads.find(t=>t.id===db.active).messages.at(-1);
  return [db.results[message.resultId].type,Object.values(db.results).filter(r=>r.type==='intake').flatMap(r=>r.terms)];
 });
 assert.deepEqual(saved,['save',['bonjour']]);
 assert.deepEqual(await p.evaluate(()=>bank.all()),['bonjour']);
 assert.deepEqual(await p.evaluate(()=>bank.mastered()),[]);
 await send('自由主题，写一段在面包店的两人对话');
 const d=await result();assert.equal(d.type,'dialogue');assert.ok(!d.scope&&!d.sources.length);
 if(live)console.log('dialogue',d.metrics.total,d.status,d.lines.slice(0,4).map(x=>x[0]));
 await send('改成两人对话');assert.equal((await result()).scope,null);
 await send('角色扮演，你是面包师。');await send('Bonjour, une baguette, merci.');
 assert.equal(await p.evaluate(()=>read('learning').threads[0].role.lines.length),3);
 await p.click('#finishRole');assert.equal((await result()).type,'role');
 for(const [key,count] of [['read',1],['library',2],['listen',3]]){
  await p.click('[href="#'+key+'"]');
  const section=p.locator('#'+key+' .archive:has(input)');
  await section.locator('summary').click();
  if(key==='listen')await section.locator('select').selectOption('dialogue');
  assert.equal(await section.locator('.record').count(),count,JSON.stringify(await section.locator('.record').allInnerTexts()));
  await section.locator('.record').first().click();
  if(key==='listen'){
   assert.match(await p.innerText('dialog[open]'),/B · Bonjour, une baguette/);
   await p.keyboard.press('Escape');
   await section.locator('.record').first().click();
  }
  assert.ok(await p.isVisible('dialog .backChat'));await p.keyboard.press('Escape');
 }
 await p.click('[href="#chat"]');
 if(!live){
  busy=true;await send('请解释 bonjour');assert.match(await p.innerText('#warning'),/忙/);
  busy=false;wait=true;
  await p.evaluate(()=>{$('submitChat').click();$('submitChat').click()});
  await p.click('#stopChat');await p.waitForTimeout(800);
  assert.equal(await p.evaluate(()=>read('learning').threads[0].messages.at(-1).answer),undefined);
  await p.fill('#ask','Un autre texte');
  await p.locator('#thread button').last().click();await done();
  assert.equal(await p.inputValue('#ask'),'Un autre texte');
  await p.evaluate(()=>Storage.prototype.setItem=()=>{throw Error('quota')});
  await send('保存 ami');assert.equal(await p.inputValue('#ask'),'保存 ami');
  assert.deepEqual(await p.evaluate(()=>bank.all()),['bonjour']);
 }
 assert.deepEqual(errors,[]);console.log('PASS actions',live?'live':'fixture');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
