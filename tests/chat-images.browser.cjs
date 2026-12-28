// Use the authenticated disposable server only. LIVE=1 uses local Ollama.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(12000);
  const errors=[],calls=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().endsWith('/chat/images')||r.url().endsWith('/tutor/reply'))console.log(r.status(),r.url())});
  page.on('pageerror',e=>console.log(e.message));
  const shot=async name=>{if(process.env.SCREENS)await page.screenshot({path:'private/p0/screens/images-'+name+'.png'})};
  const url='http://127.0.0.1:'+(process.env.QA_PORT||18766)+'/#chat';
  const login=async p=>{
   await p.goto(url);
   await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');
   await p.click('form button');
   await p.waitForSelector('#attachChat');
  };
  await login(page);
  await page.selectOption('#language','zh-CN');await page.click('#fresh');
  const file={name:'exercise.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=1250;canvas.height=320;
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1250,320);
   ctx.fillStyle='#16463c';ctx.font='bold 48px Arial';ctx.fillText('Complétez avec le verbe être.',50,78);
   ctx.font='48px Arial';ctx.fillText('1. Je ___ à Paris.',50,170);ctx.fillText('2. Vous ___ en France.',50,250);
   return canvas.toDataURL().split(',')[1];
  }),'base64')};
  let release,fail=false;
  const pending=new Promise(resolve=>release=resolve);
  await page.route('**/chat/images',async r=>{
   if(fail)return r.abort();
   await pending;return r.continue();
  });
  await page.route('**/tutor/reply',async r=>{
   calls.push(r.request().postDataJSON());
   if(process.env.LIVE==='1')return r.continue();
   return r.fulfill({json:{text:'1. Je suis à Paris.\n2. Vous êtes en France.'}});
  });
  const upload=()=>page.setInputFiles('#chatFiles',file);
  await upload();
  await page.waitForSelector('.chatDraft img');
  await page.click('#submitChat');
  assert.equal(await page.inputValue('#ask'),'');assert.equal(calls.length,0);
  await shot('draft');
  await page.getByRole('button',{name:'取消发送'}).click();
  assert.equal(await page.locator('#ask').isEditable(),true);
  await page.click('#submitChat');release();
  const waitReply=async n=>page.waitForFunction(n=>document.querySelectorAll('#thread .sentImages').length===n&&!$('submitChat').disabled,n,{timeout:160000});
  await page.waitForSelector('.sentImages',{timeout:15000}).catch(async e=>{console.log(await page.innerText('#chatComposer'));throw e});
  await waitReply(1);
  assert.equal(calls.length,1);assert.equal(calls[0].kind,'screenshot');
  assert.match(calls[0].context,/Je.*Paris/);assert.equal(calls[0].automatic,true);assert.equal(calls[0].language,'zh-CN');
  assert.equal(await page.locator('#thread .bubble').last().textContent(),'');
  const reply=await page.locator('#thread').innerText();
  console.log(reply.slice(0,360));
  await shot('mobile');
  assert.match(reply,/suis/i);assert.match(reply,/êtes/i);
  if(process.env.LIVE==='1'){
   assert.match(reply,/être · 现在时/);assert.match(reply,/Vous êtes en France/);
  }
  for(const width of [320,375,390,430,768,1280,1440]){
   await page.setViewportSize({width,height:844});
   assert(await page.evaluate(()=>$('thread').scrollWidth<=$('thread').clientWidth+1&&document.body.scrollWidth<=innerWidth));
  }
  await page.setViewportSize({width:390,height:844});
  const saved=await page.locator('.sentImages img').getAttribute('src');
  assert.match(saved,/thumbnail=true/);
  const open=async p=>{
   await p.locator('.sentImages .chatThumb').first().click();
   await p.waitForFunction(()=>document.querySelector('.chatViewer img')?.naturalWidth===1250);
   await p.locator('.chatViewer .bar button').first().click();
   await p.keyboard.press('Escape');
  };
  await open(page);
  await page.reload();await page.waitForSelector('.sentImages img');
  await open(page);
  const other=await browser.newPage();
  await login(other);
  await other.waitForSelector('.sentImages img[src="'+saved+'"]');
  await open(other);await other.close();
  await page.setViewportSize({width:1280,height:900});
  await shot('desktop');
  const q='请用中文解释第二题里 vous 的意思。';
  await page.fill('#ask',q);fail=true;await upload();
  await page.waitForSelector('.chatDraft button:nth-of-type(3)');
  assert.equal(await page.inputValue('#ask'),q);
  fail=false;await page.locator('.chatDraft button').last().click();
  await page.waitForSelector('.chatDraft:not(:has(small)) .chatThumb');
  await page.click('.chatDraft .chatThumb');await page.click('.chatViewer summary');
  assert.match(await page.inputValue('.chatViewer textarea'),/Paris/);
  await page.fill('.chatViewer textarea','2. Vous êtes en France.');
  await shot('viewer');await page.keyboard.press('Escape');
  await page.click('#submitChat');await waitReply(2);
  assert.equal(await page.locator('#thread .bodyText').count(),2);assert.equal(calls[1].automatic,false);assert.equal(calls[1].prompt,q);
  if(process.env.LIVE==='1'){
   const answer=await page.locator('#thread .bodyText').last().innerText();
   console.log(answer.slice(0,260));assert.match(answer,/您|你们/);
  }
  assert.equal(calls[1].context,'2. Vous êtes en France.');
  assert.equal(await page.locator('#thread .bubble').last().textContent(),q);
  await page.locator('#thread button').filter({hasText:/编辑重发|Edit prompt/}).last().click();
  assert.equal(await page.inputValue('#ask'),q);
  await page.click('.dropImage');assert.equal(await page.locator('.chatDraft').count(),0);
  await open(page);
  await page.click('#fresh');
  await page.selectOption('#language','en');
  await page.setViewportSize({width:320,height:720});
  await page.setInputFiles('#chatFiles',[file,file]);
  await page.waitForFunction(()=>document.querySelectorAll('.chatDraft').length===2&&!document.querySelector('.chatDraft small'));
  assert.equal(await page.locator('.chatDraft img').count(),2);
  assert.equal(calls.length,2);
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await page.click('#fresh');assert.equal(await page.locator('.chatDraft').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS queue, Vision, original, reload, second browser, retry, question, correction, removal');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
