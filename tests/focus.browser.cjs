const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const url='http://127.0.0.1:18766/#today';
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(8500);
  const go=async id=>{await p.click('a[href="#'+id+'"]');await p.waitForSelector('#'+id)};
  const shot=async key=>p.screenshot({path:'private/screens/'+key+'.png'});
  await p.goto(url);
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>window.practice&&textbook.current()&&/synced/i.test(document.querySelector('#historySync').textContent));
  await go('chat');await p.click('#fresh');
  const send=async text=>{
   const n=await p.locator('#thread .answer').count();
   await p.fill('#ask',text);await p.click('#submitChat');
   await p.waitForFunction(i=>document.querySelectorAll('#thread .answer').length>i,n);
   return p.locator('#thread .answer').last().innerText();
  };
  await send('考我 aller 的变位');
  assert.match(await send('帮我解释练习册第七页第二题。'),/Transformez/);
  assert.match(await send('解释详细一些'),/mari/);
  assert.match(await send('第二个呢'),/Roberta/);
  assert.match(await send('用英语解释'),/masculine singular/);
  const last=await p.evaluate(()=>Object.values(read('learning').results).at(-1));
  assert.equal(last.task.depth,3);assert.equal(last.task.pdf,10);
  assert.equal(last.task.index,2);
  await shot('focus');await p.click('.related');
  assert.match(await p.innerText('#recallSession'),/frère/);await p.click('#endPractice');
  await p.setViewportSize({width:1280,height:820});await shot('focusDesktop');
  await p.check('#only');
  let calls=0;p.on('request',r=>{if(r.url().endsWith('/tutor/reply'))calls++});
  const strict=await send('为什么这里用这个');
  assert.doesNotMatch(strict,/américain|辅导示例|Tutor example/);
  const overview=await send('总结第一单元前三课所有学过的语法。');
  assert.match(overview,/La conjugaison/);assert.match(overview,/article défini/);assert.match(overview,/possessif/);
  await shot('overview');
  await p.fill('#ask','考我 avoir 的变位');await p.click('#submitChat');
  await p.waitForSelector('#warning:not(:empty)');
  assert.equal(calls,0);
  assert.deepEqual(errors,[]);
  console.log('PASS focus');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
