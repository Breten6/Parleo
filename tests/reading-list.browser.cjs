// Run with the disposable account server. No external synthesis.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(10000);
  const errors=[],speech=[],model=[],other=[];
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{
   if(req.url().endsWith('/reader/speech'))speech.push(req.postDataJSON());
   if(req.url().endsWith('/tutor/reply'))model.push(1);
   if(/\/reader\/(translation|ipa)$/.test(req.url()))other.push(req.postDataJSON().text);
  });
  await p.goto('http://127.0.0.1:'+(process.env.QA_PORT||18766)+'/#chat');
  await p.fill('[name=name]','owner');
  await p.fill('[name=password]','disposable-test');
  await p.click('form button');
  await p.waitForFunction(()=>document.getElementById('scope')?.options.length>1);
  await p.selectOption('#language','zh-CN');
  await p.click('#fresh');
  await p.click('#chooseScope');
  await p.locator('.scopeFooter button').first().click();
  await p.check('#pick-u1');await p.click('#applyScope');
  const sentences=["Moi, je m'appelle Marie","Toi, tu t'appelles Hélène","Nous sommes chinois, et vous?","Il va au cinéma, et elle?","Pascal aime la musique, et toi?","Nous sommes avec eux.","Ils vont chez elle."];
  await p.fill('#ask','大声朗读以下8个句子'+sentences.map(s=>'« '+s+' »').join(' '));
  await p.press('#ask','Enter');
  const card=p.locator('#thread .sentencePlayer').last();
  const rows=card.locator('.sentencePlay');
  await card.waitFor();
  assert.equal(await rows.count(),7);
  assert.match(await card.innerText(),/8 句，已识别 7 句/);
  assert.deepEqual(await rows.locator('[lang=fr]').allTextContents(),sentences);
  assert.deepEqual([speech,model,other],[[],[],[]]);
  if(process.env.SCREENS)await p.screenshot({path:'private/p0/screens/reading-list.png'});
  await card.locator('.primary').click();
  await p.waitForFunction(()=>document.querySelector('#thread .sentencePlayer [role=status]')?.innerText==='朗读完成');
  assert.deepEqual(speech.filter(x=>!x.cloud_consent).map(x=>x.text),sentences);
  assert.ok(speech.every(x=>x.voice==='fr-FR-Chirp3-HD-Aoede'));
  await p.reload();await card.waitFor();
  await rows.nth(2).click();
  await p.waitForFunction(()=>document.querySelector('#thread .sentencePlayer [role=status]')?.innerText==='朗读完成');
  assert.equal(speech.at(-1).text,sentences[2]);
  await p.route('**/reader/ipa',r=>r.fulfill({json:{value:'test IPA'}}));
  await p.route('**/reader/translation',r=>r.fulfill({json:{value:'练习'}}));
  await card.locator('button[aria-expanded]').nth(1).click();
  await card.getByText('练习',{exact:false}).first().waitFor();
  assert.deepEqual(other,[sentences[1],sentences[1]]);
  let release;
  await p.route('**/reader/speech',r=>new Promise(resolve=>{release=()=>resolve(r.abort())}),{times:1});
  const held=p.waitForRequest('**/reader/speech');
  await card.locator('.primary').click();await held;
  await card.getByRole('button',{name:'停止',exact:true}).click();
  release();
  assert.equal(await card.locator('[aria-current]').count(),0);
  await p.route('**/reader/speech',r=>r.fulfill({status:503}));
  const n=speech.length;
  await card.locator('.primary').click();
  await p.waitForFunction(()=>document.querySelector('#thread .sentencePlayer [role=status]')?.innerText.includes('失败'));
  assert.equal(speech.length,n+1);
  for(const width of [320,375,390,430,768,1280,1440]){
   await p.setViewportSize({width,height:844});
   assert.ok(await p.evaluate(()=>$('thread').scrollWidth<=$('thread').clientWidth+1&&document.body.scrollWidth<=innerWidth));
  }
  await p.evaluate(()=>{
   const d=read('learning'),m=d.threads.find(x=>x.id===d.active).messages.at(-1);
   delete m.resultId;delete m.word;
   m.type='chat';m.readSource='missing';m.answer={text:'Old missing text warning'};
   save('learning',d);
   window.dispatchEvent(new CustomEvent('parleo-history-loaded',{detail:{refresh:true}}));
  });
  assert.equal(await rows.count(),7);
  assert.ok(!(await p.innerText('#thread')).includes('Old missing text warning'));
  assert.equal(await p.evaluate(()=>{const d=read('learning');return d.threads.find(x=>x.id===d.active).messages.at(-1).answer.text}),'Old missing text warning');
  await p.evaluate(()=>{const m=$('readerMode');m.value='forvo';m.dispatchEvent(new Event('change'))});
  assert.ok(await card.locator('.primary').isHidden());
  assert.ok(await card.locator('.listMode').isVisible());
  assert.equal(speech.length,n+1);
  assert.deepEqual(model,[]);assert.deepEqual(errors,[]);
  console.log('PASS U1, seven ordered sentences, simulated speech, single replay, reload, IPA, outage and widths');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
