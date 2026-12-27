// Requires Playwright, Chrome and a running local study server.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    const requests=[];p.on('request',r=>requests.push(r.url()));
    await p.goto('http://127.0.0.1:8765/#textbook');
    const switchTo=lang=>p.selectOption('#language',lang);
    await p.waitForSelector('#book');
    assert.equal(await p.inputValue('#language'),'en');
    await switchTo('zh-CN');
    await p.waitForFunction(()=>locale==='zh-CN');
    await p.click('#imports summary');
    await p.click('#manual');
    await p.fill('#pages textarea','Leçon 7\nGrammaire : le présent\nJe bois un café.');
    await p.click('#choices button:last-child');
    await switchTo('en');
    assert.match(await p.innerText('#outline'),/Grammar clues/);
    assert.equal(await p.inputValue('#words'),'');
    assert.equal(await p.getAttribute('#choices button:last-child','aria-pressed'),'false');
    assert.equal(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),true);
    await p.click('#confirm');
    await p.click('#courses summary');
    await switchTo('zh-CN');
    assert.match(await p.innerText('#courses'),/语法线索/);
    await switchTo('en');
    await p.reload();
    await p.waitForSelector('#book');
    assert.equal(await p.inputValue('#language'),'en');
    assert.equal(await p.locator('#lessons,#practice,#cards').count(),0);
    assert(await p.isHidden('#player'));
    assert(!requests.some(u=>/lessons.json|vocabulary$|study\/audio/.test(u)));
    assert.deepEqual(errors,[]);
    console.log('PASS language, no samples, draft, persistence and mobile layout');
  }finally{await browser.close();}
})();
