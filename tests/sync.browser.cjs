// Run against a disposable learner database only.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const open=async width=>{
   const p=await b.newPage({viewport:{width,height:800}});
   await p.goto('http://127.0.0.1:18765/#library');
   await p.waitForFunction(()=>window.textbook?.current());
   return p;
  };
  const a=await open(1200),bPhone=await open(375);
  const sync=async p=>{
   await p.click('#settingsButton');await p.click('#syncLearner');await p.keyboard.press('Escape');
   await p.waitForFunction(()=>!$('syncLearner').disabled&&/已同步|Synced/.test($('syncLearner').textContent),null,{timeout:5000});
  };
  await a.evaluate(()=>{save('wordBank',[['bonjour','master']]);textbook.setPosition({...textbook.current(),number:'4'})});
  await sync(a);
  bPhone.on('dialog',d=>d.accept());
  await sync(bPhone);
  assert.deepEqual(await bPhone.evaluate(()=>[bank.mastered(),textbook.current().number]),[['bonjour'],'4']);
  await bPhone.evaluate(()=>{save('wordBank',[...bank.snapshot(),['salut','revise']]);textbook.setPosition({...textbook.current(),number:'5'})});
  await a.evaluate(()=>save('wordBank',[...bank.snapshot(),['merci','studied']]));
  await sync(bPhone);await sync(a);
  assert.deepEqual(await a.evaluate(()=>[bank.all().sort(),textbook.current().number]),[['bonjour','merci','salut'],'5']);
  await sync(bPhone);
  await a.evaluate(()=>save('wordBank',[...new Map(bank.snapshot()).set('salut','master')]));
  await bPhone.evaluate(()=>save('wordBank',[...new Map(bank.snapshot()).set('salut','studied')]));
  await sync(a);
  await sync(bPhone);
  assert.ok(await bPhone.evaluate(()=>bank.mastered().includes('salut')));
  await a.evaluate(()=>save('wordBank',bank.snapshot().filter(([word])=>word!=='merci')));
  await sync(a);await sync(bPhone);
  assert.deepEqual(await bPhone.evaluate(()=>bank.all().sort()),['bonjour','salut']);
  assert.ok(await bPhone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('PASS desktop / phone bidirectional sync and merge');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
