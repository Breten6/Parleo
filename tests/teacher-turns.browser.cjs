const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}}),errors=[],calls=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.goto('http://127.0.0.1:18766/#chat');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  await p.selectOption('#language','zh-CN');await p.click('#fresh');
  await p.route('**/tutor/reply',r=>{calls.push(r.request().postDataJSON().prompt);return r.abort()});
  const send=async q=>{
   const n=await p.locator('#thread .answer').count();
   await p.fill('#ask',q);await p.press('#ask','Enter');
   await p.waitForFunction(i=>document.querySelectorAll('#thread .answer').length>i,n).catch(async e=>{console.log(q,calls,(await p.locator('#thread').innerText()).slice(-240));throw e});
   return p.locator('#thread .answer').last().innerText();
  };
  assert.match(await send('habiter 的变位'),/habitez/);
  assert.match(await send('那 aller 呢'),/nous allons/);
  assert.match(await send('改成疑问句'),/Est-ce qu’ils vont au parc/);
  assert.match(await send('faire 呢'),/vous faites/);
  assert.match(await send('我经常去健身房怎么说？'),/Je vais souvent à la salle de sport/);
  assert.match(await send('我们有时去游泳池怎么说？'),/Nous allons parfois à la piscine/);
  assert.match(await send('mes 怎么发音'),/me/);
  assert.match(await send('为什么法国是阴性？'),/la France/);
  assert.match(await send('Je vas au cinéma.'),/Je vais au cinéma/);
  await p.getByText('记录错题并练习').click();await p.click('#endPractice');
  assert.equal(await p.evaluate(()=>coach.history().find(g=>g.key==='aller · je').errors),1);
  await p.evaluate(()=>bank.importTerms(['ici','demain']));
  assert.match(await send('用我今天刚加的单词给我出一些练习。'),/今天新增的词/);
  assert.match(await send('找到你昨天给我生成的那篇文章。'),/没有找到/);
  assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
