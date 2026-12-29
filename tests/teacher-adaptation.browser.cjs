const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(8500);
  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');
  await p.fill('[name=password]','disposable-test');
  await p.click('form button');
  await p.waitForFunction(()=>window.coach&&window.textbook&&textbook.current());
  await p.evaluate(()=>coach.start('Quick check',[tutorEngine.conjugate('parler',practice.verbs.parler)[3]]));
  await p.fill('#recall','par');
  await p.click('#hintCard');
  await p.click('#moreHint');
  assert.equal(await p.inputValue('#recall'),'par');
  assert.match(await p.innerText('#recallSession'),/pa_____/);
  await p.fill('#recall','nous parlons');
  await p.click('#checkCard');
  const text=await p.innerText('#recallSession');
  assert.match(text,/nous parlons/);
  assert(!text.includes('nous parlons → parlons'));
  assert.equal(await p.evaluate(()=>coach.history().reduce((n,g)=>n+g.correct,0)),0);
  assert.equal(await p.evaluate(()=>coach.sessions()[0].attempts[0].hint),true);
  console.log('PASS incremental cues and independent credit');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
