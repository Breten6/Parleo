const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1280,height:840}}),errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});

  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());

  const calls=[],close='#sideChat>div:first-child button:last-child';
  await p.route('**/tutor/reply',r=>{calls.push(r.request().postDataJSON());return r.fulfill({json:{text:'Mock reply'}})});
  await p.fill('#ask','Main draft');
  await p.click('[href="#read"]');
  await p.fill('#sourceText','Bonjour Léa. Paul danse. Michel joue.');
  await p.evaluate(()=>{window.scrollTo(0,100);$('sourceText').setSelectionRange(13,24)});
  const pos=await p.evaluate(()=>scrollY);
  await p.click('#askTeacher');assert.equal(await p.innerText('#sideChat blockquote'),'Paul danse.');
  await p.fill('#sideAsk','A draft');await p.click(close);
  assert.equal(pos,await p.evaluate(()=>scrollY));
  await p.click('#askTeacher');assert.equal(await p.inputValue('#sideAsk'),'A draft');
  await p.click('#sideSend');await p.waitForSelector('#sideLog .bodyText');
  assert.equal(calls[0].context,'Reader · Selection\nPaul danse.');
  await p.fill('#sideAsk','用这句话考我听写');await p.click('#sideSend');
  await p.locator('#sideLog').getByText('Start practice').click();
  assert.deepEqual(await p.evaluate(()=>coach.sessions()[0].items.map(q=>q.answer)),['Paul danse.']);
  await p.click('#endPractice');await p.click('#askTeacher');
  await p.click('#detachContext');assert(!await p.isVisible('#sideChat blockquote'));
  await p.fill('#sideAsk','A different topic');await p.click('#sideSend');
  await p.waitForSelector('#sideLog .bodyText');
  assert.equal(calls[1].context,'');assert.deepEqual(calls[1].turns,[]);
  await p.click(close);await p.click('[href="#textbook"]');
  await p.click('#askTeacher');
  assert.match(await p.innerText('#sideChat .contextLabel'),/Unit/);
  await p.click(close);
  await p.evaluate(()=>{bank.importTerms(['pomme','danser']);location.hash='library'});
  await p.locator('#bankRows input[type=checkbox]').first().check();
  await p.click('#askTeacher');
  assert.match(await p.innerText('#sideChat blockquote'),/^(pomme|danser)$/);
  await p.click(close);await p.click('[href="#chat"]');
  assert.equal(await p.inputValue('#ask'),'Main draft');
  await p.evaluate(()=>coach.grammar());
  const group=p.locator('#recallSession details').first();
  await group.locator('summary').click();await group.getByText('Ask teacher').click();
  assert.match(await p.innerText('#sideChat .contextLabel'),/Grammar/);
  await p.setViewportSize({width:390,height:844});
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/context.png'});
  await p.click(close);assert(await group.evaluate(d=>d.open));
  await p.click('#endPractice');await p.waitForSelector('#ask');
  await p.evaluate(()=>voicePractice.open({lines:['Bonjour !','Bonsoir !'],index:1,lookup:async()=> 'bɔ̃.swaʁ',play:()=>{},stop:()=>{},t:(zh,en)=>en}));
  await p.click('.askAboutSpeech');
  assert.equal(await p.innerText('.voiceLab #sideChat blockquote'),'Bonsoir !');
  await p.fill('#sideAsk','Draft about this sentence');
  await p.click(close);assert.equal(await p.innerText('.voicePhrase'),'Bonsoir !');
  await p.click('.voiceExit');
  assert.equal(await p.inputValue('#ask'),'Main draft');

  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
