const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(7000);
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
   writeText:async text=>{window.copied=text},readText:async()=>window.copied
  }}));
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+(process.env.QA_PORT||18766)+'/#chat');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.getElementById('scope')?.options.length>1);
  await p.selectOption('#language','zh-CN');
  await p.click('#fresh');
  await p.route('**/reader/translation',r=>r.abort('failed'));
  await p.fill('#ask','Bonjour maman 的发音');await p.click('#submitChat');await p.waitForSelector('#thread .phraseCard');
  await p.click('#settingsButton');
  const panel=p.locator('#developerTools');
  for(let i=0;i<5;i++)await p.locator('#preferences h2').click();
  await panel.getByText('服务器已连接').waitFor();
  const preview=panel.locator('textarea[readonly]'),include=panel.locator('input');
  await panel.getByText('音标自检').click();
  await panel.getByText(/音标正常/).waitFor();
  const report=await preview.inputValue();
  assert.match(report,/readingCandidate/);
  assert.match(report,/server \/reader\/ipa 200/);assert.match(report,/browser \/reader\/translation network/);
  assert.match(report,/browser chat .*"source":"explicit"/);
  assert.doesNotMatch(report,/Bonjour|maman|disposable-test|password|parleo_session/);
  await panel.locator('textarea:not([readonly])').fill('token=SECRET123 name@example.org https://secret.invalid/');
  await include.check();
  await panel.getByText('含原文复制').click();
  const copied=await p.evaluate(()=>navigator.clipboard.readText());
  assert.match(copied,/Bonjour maman/);assert.doesNotMatch(copied,/SECRET123|example.org|secret.invalid/);
  await panel.getByText('刷新').click();await panel.getByText(/服务器已连接/).waitFor();
  assert.equal(await include.isChecked(),false);
  await panel.locator('textarea:not([readonly])').fill('');
  if(process.env.SCREENS)await p.screenshot({path:'private/p0/screens/debug.png'});
  await panel.getByText('关闭').click();await p.keyboard.press('Escape');
  await p.selectOption('#language','en');
  await p.keyboard.press('Alt+Shift+KeyD');
  await panel.getByText('Server connected').waitFor();
  for(const width of [320,375,390,430,768,1280,1440]){
   await p.setViewportSize({width,height:800});
   assert(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth+1),'overflow at '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS developer gestures, owner trace, network error, opt-in text, clipboard, filtering and responsive widths');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
