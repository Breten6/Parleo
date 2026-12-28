// Disposable loopback server only. Verify the complete routing path, including saved history.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const calls=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(9000);
  await p.route('**/tutor/reply',r=>{calls.push('model');return r.abort()});
  await p.goto('http://127.0.0.1:'+(process.env.QA_PORT||18973)+'/#chat');
  await p.selectOption('#language','zh-CN');
  await p.click('#fresh');
  const ask=async text=>{
   const n=await p.locator('#thread .bubble').count();
   await p.fill('#ask',text);await p.press('#ask','Enter');
   await p.waitForFunction(n=>document.querySelectorAll('#thread .bubble').length>n&&!$('submitChat').disabled,n);
   return p.locator('#thread>div').last().innerText();
  };
  const noun=await ask('habit的多种形态');
  assert.match(noun,/衣服/);assert.match(noun,/habitude/);
  const verb=await ask('habiter的多种形态');
  assert.match(verb,/J’habite à Paris/);assert.match(verb,/Vous habitez/);
  assert.doesNotMatch(verb,/je habite|习惯/i);
  assert.equal(await p.locator('#thread table tr').count(),7);
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  if(process.env.SCREENS)await p.screenshot({path:'private/p0/screens/verb-forms.png'});
  await p.reload();await p.waitForSelector('#thread table');
  assert.match(await ask('改成疑问句'),/Est-ce que vous habitez/);
  assert.match(await ask('aller的多种形态'),/nous allons/i);
  assert.match(await ask('考我habiter的六个人称变位'),/6 题/);
  assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);
  console.log('PASS habit, habiter, reload, question forms, verb change and quiz without model calls');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
