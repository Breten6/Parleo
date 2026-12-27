// Load a locally generated long article in a clean, muted browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const story=JSON.parse(require('node:fs').readFileSync('private/long-test.json','utf8'));
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:375,height:812}});
  await p.addInitScript(data=>localStorage.setItem('parleo.lastStory',JSON.stringify(data)),{...story,topic:'Test local'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:8765/#listen');
  await p.evaluate(()=>voices.select('Thomas'));
  await p.click('#restoreStory');
  await p.waitForFunction(()=>!document.querySelector('#storyFields').disabled,null,{timeout:240000});
  assert(await p.isVisible('#player'),await p.innerText('#storyMessage'));
  assert.equal(await p.locator('#lines > *').count(),story.lines.length);
  await p.check('#loop');await p.click('#play');
  await p.waitForFunction(()=>document.querySelector('#progress').value>0);
  await p.click('#next');await p.click('#translate');
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS muted Thomas playback',story.metrics.total,story.lines.length);
 }finally{await browser.close()}
})();
