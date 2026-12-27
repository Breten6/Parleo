const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:375,height:800}});
  p.setDefaultTimeout(6000);
  const calls=[];
  await p.route('**/reader/voices',r=>r.fulfill({json:{google:false}}));
  await p.route('**/reader/translation',r=>r.fulfill({json:{value:'Simulated'}}));
  await p.route('**/reader/speech',r=>{
   const body=r.request().postDataJSON();
   calls.push(body);
   return body.cloud_consent?r.abort():r.continue();
  });
  await p.goto('http://127.0.0.1:8765/#read');
  await p.selectOption('#readerMode','thomas');
  const picker=p.locator('#readVoice select').first();
  await picker.selectOption('fr-FR');
  await p.fill('#sourceText','Vous êtes Madame Falco ?');
  await p.click('#readNow');
  await p.click('#speech button');
  await p.waitForFunction(()=>document.querySelector('#readAudio').currentTime>0);
  assert.equal(calls.length,2);
  assert.match(calls[0].voice,/^fr-FR-Chirp3-HD-/);
  assert.equal(calls[1].voice,'Thomas');
  assert(calls.every(c=>!c.cloud_consent));
  assert.equal(await picker.inputValue(),'fr-FR');
  await p.click('#readVoice small button');
  await p.reload();
  assert.equal(await picker.inputValue(),'Thomas');
  console.log('PASS local playback and saved switch');
 }finally{await browser.close()}
})();
