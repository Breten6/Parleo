const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try {
  const p=await browser.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>console.log(e.message));
  await p.goto('http://127.0.0.1:8765/#textbook');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>locale==='zh-CN');
  await p.fill('#volume','Test');await p.fill('#unit','0');await p.fill('#lessonNumber','2');
  await p.click('#position button');await p.click('#imports summary');
  for(const sentence of ['Je bois un café.','Je bois du thé.']){
    await p.click('#manual');await p.fill('#pages textarea',sentence);
    assert(await p.isChecked('#linkCourse'));await p.click('#confirm');
  }
  await p.reload();await p.selectOption('#language','zh-CN');await p.waitForSelector('#prompt');
  assert.match(await p.innerText('#bookStats'),/2 份资料/);
  await p.fill('#guess','bois');await p.click('#fill button');
  assert.match(await p.innerText('#result'),/一致/);
  await p.selectOption('#language','en');
  assert.match(await p.innerText('#result'),/Matches/);
  await p.fill('#lessonNumber','3');await p.click('#position button');
  assert(await p.isHidden('#cloze'));
  await p.click('#imports summary');
  await p.click('#manual');await p.fill('#pages textarea','Un café avec du lait.');
  await p.click('#confirm');
  assert.match(await p.innerText('#chapterCount'),/New 1 · Repeated 1 · Total 4/);
  await p.selectOption('#chapterScope','fresh');
  assert.equal(await p.innerText('#chapterTerms'),'lait');
  await p.click('a[href="#read"]');
  await p.selectOption('#readerMode','forvo');
  await p.fill('#sourceText','Mon brouillon');
  await p.click('a[href="#textbook"]');
  await p.click('#chapterTerms button');
  assert.equal(await p.innerText('#excerpt'),'lait');
  assert.equal(await p.inputValue('#sourceText'),'Mon brouillon');
  assert(await p.isVisible('#forvoPanel'));
  await p.click('a[href="#textbook"]');
  await p.selectOption('#chapterScope','all');
  await p.selectOption('#history',{index:1});
  assert.doesNotMatch(await p.innerText('#chapterTerms'),/lait/);
  assert.match(await p.innerText('#chapterCount'),/Total 3/);
  await p.reload();
  await p.waitForSelector('#chapterTerms button');
  assert.match(await p.innerText('#chapterCount'),/Total 3/);
  assert(await p.isVisible('#cloze'));
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  console.log('PASS textbook grouping, persistence, gap fill, lesson isolation, bilingual UI');
 }finally{await browser.close();}
})();
