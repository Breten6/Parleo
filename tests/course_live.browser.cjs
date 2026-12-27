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
  await p.check('#only');
  const missing=await ask('第一单元第三课 PDF 第999页讲了什么？');
  assert.equal(missing.refs,0);assert.ok(!missing.extra);assert.equal(models,0);
  await p.uncheck('#only');
  const supplemental=await ask('第一单元第三课 PDF 第999页有这个词吗？请解释 ordinateur。');
  assert.equal(supplemental.refs,0);assert.ok(supplemental.extra);assert.equal(models,1);
  await p.reload();await p.click('[href="#textbook"]');await p.click('#textbook .archive summary');
  await p.selectOption('#textbook .archive select','*');
  await p.locator('#textbook .record').first().click();await p.click('.backChat');
  assert.equal(await p.locator('#thread>div').last().getAttribute('id'),'msg-'+supplemental.id);
  assert.equal(await p.evaluate(()=>JSON.stringify(textbook.current())),state);
  p.on('dialog',d=>d.accept());await p.click('#deleteThread');
  assert.ok(await p.evaluate(id=>{const r=read('learning').results[id];return !!r&&!r.threadId&&!r.messageId},supplemental.id));
  assert.equal(models,1);
  console.log('PASS real missing page, supplement, lesson archive, backlink and deletion');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
