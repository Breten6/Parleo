// Run only with tests/account_server.py, which simulates Google speech.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(9000);
  const errors=[],calls=[],speech=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{
   if(req.url().endsWith('/reader/speech'))speech.push(req.postDataJSON());
   if(req.url().endsWith('/tutor/reply'))calls.push('tutor');
  });
  p.on('dialog',d=>d.accept());
  const fr='Trouvez un ami français';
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
  await p.route('**/chat/images',async r=>r.fulfill({json:{id:(await (await r.fetch()).json()).id,lines:['Trouvez un ami','français']}}));
  if(!process.env.LIVE)await p.route('**/reader/translation',r=>r.fulfill({json:{value:'找一位法国朋友'}}));
  const send=async text=>{
   if(text)await p.fill('#ask',text);
   const n=await p.locator('#thread .bubble').count();
   await p.press('#ask','Enter');
   await p.waitForFunction(n=>document.querySelectorAll('#thread .bubble').length>n&&!$('submitChat').disabled,n,{timeout:75000});
  };
  await p.evaluate(async()=>{
   const canvas=document.createElement('canvas');
   const blob=await new Promise(resolve=>canvas.toBlob(resolve));
   const data=new DataTransfer();data.items.add(new File([blob],'exercise.png',{type:'image/png'}));
   $('ask').dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,cancelable:true}));
  });
  await p.waitForSelector('.chatDraft .chatThumb');assert.equal(await p.inputValue('#ask'),'');
  for(const q of [null,'我要意思和音标和发音',fr+'的啊',fr+'的发音']){
   await send(q);
   const r=await p.evaluate(()=>{const d=read('learning');return d.results[d.threads.find(t=>t.id===d.active).messages.at(-1).resultId]});
   assert.equal(r?.word,fr);assert.match(r.meaning,/法.*友/);assert.match(r.phonetics,/tʁuvez? œ̃n ami fʁɑ̃sɛ/);
   assert.deepEqual(r.scopes.map(s=>s.unit),['1','1','1','1']);
  }
  assert.deepEqual(calls,[]);assert.deepEqual(speech,[]);
  const trigger=p.locator('#thread .ipaTrigger').last();
  await trigger.click();
  await p.locator('#thread .ipaCoach').last().getByText(/鼻元音/).waitFor();
  await trigger.press('Escape');
  assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  assert.deepEqual(speech,[]);
  const bar=p.locator('#thread .phrasePlayer').last();
  await bar.locator('button').click();
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('#thread audio')).at(-1).duration>0);
  assert.equal(speech.at(-1).voice,'fr-FR-Chirp3-HD-Aoede');
  assert.equal(speech.at(-1).text,fr);
  const requests=speech.length;
  await bar.locator('button').click();assert.equal(speech.length,requests);
  await p.reload();await bar.waitFor();await bar.locator('button').click();
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('#thread audio')).at(-1).duration>0);
  if(process.env.SCREENS)await p.screenshot({path:'private/p0/screens/phrase.png'});
  for(const width of [320,375,390,430,768,1280,1440]){
   await p.setViewportSize({width,height:844});
   assert(await p.evaluate(()=>$('thread').scrollWidth<=$('thread').clientWidth+1&&document.body.scrollWidth<=innerWidth));
  }
  await p.route('**/reader/translation',r=>r.fulfill({status:503}));
  await send('Bonjour madame 的发音');
  assert.match(await p.locator('#thread .phraseCard').last().innerText(),/翻译暂不可用/);
  assert(await bar.locator('button').isVisible());
  await p.click('#fresh');await send('我要意思和音标和发音');
  assert.equal(await p.locator('#thread .phraseCard').count(),0);
  assert.match(await p.innerText('#thread'),/粘贴或选中/);
  assert.deepEqual(errors,[]);
  console.log('PASS OCR, U1, four turns, reference IPA, manual simulated speech, reload, widths, outage and new thread');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
