// Only local services, isolated storage. Never print source passages.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await browser.newPage();
  let models=0;
  p.on('response',r=>{if(r.url().endsWith('/tutor/reply'))console.log('Supplement status',r.status())});
  p.on('request',r=>{if(r.url().endsWith('/tutor/reply'))models++});
  await p.goto('http://127.0.0.1:8765/#chat');
  await p.waitForFunction(()=>$('scope').options.length>1&&textbook.current());
  const state=await p.evaluate(()=>JSON.stringify(textbook.current()));
  const ask=async q=>{
   await p.fill('#ask',q);await p.press('#ask','Enter');
   await p.waitForFunction(()=>!$('submitChat').disabled,null,{timeout:170000});
   return p.evaluate(()=>{
    const r=Object.values(read('learning').results).at(-1);
    return {id:r.id,refs:r.sources.length,extra:r.text.includes('模型补充（非教材）')&&!r.text.includes('暂不可用')};
   });
  };
  p.setDefaultTimeout(5000);
  for(const [query,side] of [['背诵教材P31单词表左边一列的单词','left'],['教材 PDF P33 单词表右栏','right']]){
   const result=await ask(query);
   const rows=require('../private/p0/layout/student/33.json')[side];
   const valid=await p.evaluate(({id,rows})=>{
    const r=read('learning').results[id];
    return JSON.stringify(r.drill)===JSON.stringify(rows)&&r.sources[0].printed===31&&r.sources[0].pdf===33;
   },{id:result.id,rows});
   assert.ok(valid);
   await p.locator('.answer button').filter({hasText:/开始背诵|Practice/}).last().click();
   for(const row of rows){
    await p.locator('dialog[open] button').last().click();
    assert.ok((await p.locator('dialog[open] h3').textContent()).startsWith(row[0]+' ·'));
    await p.locator('dialog[open] button').last().click();
   }
   assert.equal(await p.locator('dialog[open]').count(),0);
   console.log('PASS',side,rows.length);
  }
  assert.equal(models,0);
  assert.equal(await p.evaluate(()=>JSON.stringify(textbook.current())),state);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
