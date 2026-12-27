const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:375,height:800}});
  p.setDefaultTimeout(9000);
  await p.goto('http://127.0.0.1:18766/#chat');
  await p.fill('[name=name]','owner');
  await p.fill('[name=password]','disposable-test');
  await p.click('form button');
  await p.waitForFunction(()=>document.getElementById('scope')?.options.length>1&&textbook.current());
  for(const [q,side] of [['背诵教材P31单词表左边一列的单词','left'],['那右边呢','right']]){
   await p.fill('#ask',q);await p.press('#ask','Enter');
   await p.waitForFunction(side=>Object.values(read('learning')?.results||{}).some(r=>r.sources[0]?.id.endsWith(':'+side)),side);
   assert.deepEqual(await p.evaluate(()=>Object.values(read('learning').results).at(-1).drill),require('../private/p0/layout/student/33.json')[side]);
   if(side==='left'){
    await p.fill('#ask','给我音标');await p.press('#ask','Enter');
    await p.waitForFunction(()=>Object.values(read('learning').results).at(-1)?.ipa?.length===19);
    const ipa=await p.evaluate(()=>Object.values(read('learning').results).at(-1).ipa);
    assert.deepEqual(ipa.slice(-3),['[fij]','[fis]','[ɡaʁsɔ̃]']);
    assert.equal(ipa[11],'[bɔ̃] / [bɔn]');
   }
  }
  await p.click('a[href="#read"]');
  await p.locator('summary').filter({hasText:'Google'}).click();
  await p.getByText(/新生成的 Google|New Google/).waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('PASS P31 left to right follow-up and mobile recording panel');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
