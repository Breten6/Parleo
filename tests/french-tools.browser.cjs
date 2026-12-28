// Use a disposable loopback core, with real dictionary calls and no cloud audio.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/reader/speech',r=>{errors.push('unexpected speech');return r.abort()});
  await p.goto('http://127.0.0.1:'+(process.env.QA_PORT||18973)+'/#chat');
  await p.selectOption('#language','zh-CN');
  await p.click('#fresh');
  async function check(text,pattern){
   const n=await p.locator('#thread .bubble').count(), start=Date.now();
   await p.fill('#ask',text);await p.press('#ask','Enter');
   await p.waitForFunction(n=>document.querySelectorAll('#thread .bubble').length>n&&!$('submitChat').disabled,n);
   const result=await p.locator('#thread>div').last().innerText();
   assert.match(result,pattern);
   console.log('PASS',text,Date.now()-start,'ms');
  }
  await check('écrire的变位',/vous écrivez/);
  await check('那 nous 呢？',/nous écrivons/);
  await check('héros的定冠词',/le héros/);
  await check('adresse用ton还是ta',/ton adresse/);
  await check('纠错 Je habite à Paris.',/J’habite à Paris/);
  await check('habitez的原形',/habiter/);
  if(process.env.SCREENS)await p.screenshot({path:'private/p0/screens/grammar.png'});
  await p.reload();
  await p.locator('#thread .bodyText div').filter({hasText:'habitez →'}).last().click({position:{x:12,y:10}});
  await p.waitForFunction(()=>$('wordPopup').innerText.includes('Grammalecte'));
  assert.match(await p.innerText('#wordPopup'),/habiter/);
  for(const width of [320,390,1280]){
   await p.setViewportSize({width,height:844});
   assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&$('wordPopup').scrollWidth<=$('wordPopup').clientWidth));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
