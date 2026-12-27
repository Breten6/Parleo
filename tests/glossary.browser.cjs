const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  async function login(width){
   const p=await browser.newPage({viewport:{width,height:830}});
   p.setDefaultTimeout(10000);
   p.on('pageerror',e=>console.error(e.message));
   await p.goto('http://127.0.0.1:18766/#chat');
   await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');
   await p.click('form button');await p.waitForSelector('#ask');
   await p.waitForFunction(()=>document.querySelector('#scope').options.length>1&&textbook.current());
   return p;
  }
  const p=await login(375);
  assert.equal(await p.locator('html').getAttribute('lang'),'en');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>document.documentElement.lang==='zh-CN');
  const desktop=await login(1150);
  assert.equal(await desktop.locator('html').getAttribute('lang'),'zh-CN');
  await desktop.selectOption('#language','en');
  await desktop.waitForFunction(()=>document.documentElement.lang==='en');
  await p.bringToFront();await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await p.waitForFunction(()=>document.documentElement.lang==='en');
  let speech=0,replay=0,consents=0;
  p.on('response',req=>{
   if(!req.ok())return;
   if(req.url().endsWith('/reader/speech'))speech++;
   if(/recordings\/\d+$/.test(req.url()))replay++;
  });
  p.on('dialog',async d=>{consents++;await d.accept()});
  await p.fill('#ask','背诵教材P31单词表左边一列的单词');await p.press('#ask','Enter');
  const list=p.locator('#thread .glossary').first();
  await list.waitFor();
  assert.equal(await list.locator('.wordIpa').count(),19);
  assert.equal(await list.locator('.wordIpa').nth(16).textContent(),'[fij]');
  assert.ok(await p.evaluate(()=>document.querySelector('#thread').scrollWidth<=document.querySelector('#thread').clientWidth));
  await list.locator('select').selectOption('fr-CA-Chirp3-HD-Kore');
  const play=list.locator('.wordRow button').first();
  await play.click();
  await p.waitForFunction(()=>document.querySelector('.glossary .tools button').hidden===false);
  assert.equal(speech,1);
  await play.click();
  await p.waitForFunction(()=>document.querySelector('.glossary .tools button').hidden===false);
  assert.equal(replay,1);assert.equal(consents,1);
  await list.getByText('↻ Loop list').click();
  await p.waitForFunction(()=>document.querySelector('.glossary small').textContent.startsWith('20 /'),null,{timeout:35000});
  await p.waitForFunction(()=>document.querySelector('.glossary small').textContent.startsWith('1 /'));
  await list.getByText('Stop').click();
  assert.equal(consents,1);assert.equal(speech,20);
  await p.waitForFunction(()=>document.querySelector('#voiceUsage').textContent.includes('20 cached'));
  await desktop.bringToFront();
  desktop.on('dialog',async d=>{consents++;await d.dismiss()});
  await desktop.route('**/reader/translation',r=>r.fulfill({json:{value:'Simulated translation'}}));
  await desktop.click('a[href="#read"]');
  await desktop.selectOption('#readerMode','thomas');
  await desktop.locator('#readVoice select').first().selectOption('fr-FR');
  await desktop.fill('#sourceText','Bonjour Paris');
  await desktop.click('#readNow');
  await desktop.waitForSelector('#readAudio:not([hidden])');
  assert.equal(consents,1);
  console.log('PASS account language, mobile IPA, simulated Google audio, replay and full loop');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
