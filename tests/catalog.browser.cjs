// Local integration test with the user's private volume installed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}});
    p.setDefaultTimeout(6000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto('http://127.0.0.1:8765/#textbook');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>locale==='zh-CN');
    await p.waitForSelector('#useLesson');
    assert.equal(await p.locator('#bookUnit option').count(),10);
    if(await p.isVisible('#advance')){
      assert.match(await p.innerText('#bookSource'),/Ça va bien/);
      await p.click('#advance');
      await p.reload();await p.selectOption('#language','zh-CN');await p.waitForSelector('#useLesson');
      assert.match(await p.innerText('#bookSource'),/Correspondants/);
    }
    const choose=async(u,n)=>{
      await p.selectOption('#bookUnit',String(u));
      await p.selectOption('#bookLesson',String(n));
      await p.click('#useLesson');
    };
    await choose(0,1);
    assert.match(await p.innerText('#chapterTerms'),/pape/);
    await choose(1,1);
    assert.match(await p.innerText('#bookSource'),/Bienvenue.*20.*(24|28)/);
    assert.match(await p.innerText('#chapterCount'),/新增 27.*复现 0/);
    await p.locator('#chapterTerms button',{hasText:'madame'}).click();
    assert.equal(await p.innerText('#excerpt'),'madame');
    await p.click('a[href="#textbook"]');
    await choose(1,3);
    await p.selectOption('#chapterScope','repeated');
    assert.match(await p.innerText('#chapterTerms'),/vous/);
    await choose(9,36);
    await p.click('a[href="#textbook"]');
  await p.selectOption('#chapterScope','all');
    assert.equal(await p.locator('#chapterTerms button').count(),906);
    await p.reload();await p.selectOption('#language','zh-CN');
    await p.waitForSelector('#useLesson');
    assert.equal(await p.inputValue('#bookLesson'),'36');
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log('PASS catalog');
  }finally{await browser.close();}
})();
