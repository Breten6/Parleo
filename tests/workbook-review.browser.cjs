// Uses a disposable account and the local reviewed layout, never the production library.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(10000);
  await p.goto('http://127.0.0.1:'+(process.env.QA_PORT||18766)+'/#chat');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  await p.selectOption('#language','zh-CN');await p.click('#fresh');
  await p.route('**/tutor/reply',r=>r.abort());
  await p.fill('#ask','完成练习册P9 第1、2题，参照答案自行核对。');await p.press('#ask','Enter');
  const a=p.locator('.workbookKey[open]').last();
  await a.waitFor();
  assert.match(await a.innerText(),/prénom.*Caroline[\s\S]*téléphone — on ne sait pas[\s\S]*Nationalité — suisse/);
  assert.doesNotMatch(await p.innerText('#thread'),/Supprimer|Répondre|Amélie|OCR/);
  assert.deepEqual(await a.locator('a').evaluateAll(links=>links.map(i=>i.hash)),['#page=1','#page=2']);
  await p.reload();await a.waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/workbook.png'});
  console.log('PASS workbook page 9, checked answers, boundaries, links and reload');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
