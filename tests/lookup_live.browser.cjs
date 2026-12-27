const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:375,height:800}});
  p.setDefaultTimeout(9000);
  await p.goto('http://127.0.0.1:18766/#chat');
  await p.fill('[name=name]','owner');
  await p.fill('[name=password]','disposable-test');
  await p.click('form button');
  await p.waitForFunction(()=>document.getElementById('scope')?.options.length>1&&textbook.current());
  await p.click('a[href="#read"]');
  await p.route('**/reader/translation',route=>route.fulfill({json:{value:'Mock reader translation'}}));
  await p.fill('#sourceText','maison');
  await p.click('#readNow');
  await p.click('#excerpt',{position:{x:20,y:12}});
  const popup=p.locator('#wordPopup');
  await popup.waitFor();
  await popup.locator('.wordMeaning small').waitFor({timeout:60000});
  assert.match(await popup.locator('.wordMeaning').textContent(),/house|home/i);
  assert.match(await popup.locator('.wordIpa').textContent(),/mɛz|mez/);
  assert.match(await popup.locator('.wordExample').textContent(),/maison/i);
  await p.screenshot({path:'private/p0/screens/local-lookup.png'});
  console.log('PASS real local Qwen lookup and reference IPA from Reader');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
