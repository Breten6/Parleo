// Run only with QA_PORT, an isolated account and a synthetic French WAV.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 assert.ok(process.env.QA_PORT&&process.env.FAKE_VOICE);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+path.resolve(process.env.FAKE_VOICE)]});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[],requests=[];
  await p.addInitScript(()=>{
   const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   window.tracks=[];
   navigator.mediaDevices.getUserMedia=async options=>{
    const capture=await original(options);window.tracks.push(...capture.getTracks());return capture;
   };
  });
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
  p.setDefaultTimeout(12000);
  const url='http://127.0.0.1:'+process.env.QA_PORT;
  assert.equal((await p.request.get(url+'/speech-engine/labels.json')).status(),401);
  await p.goto(url+'/#chat');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  await p.selectOption('#language','zh-CN');await p.click('#fresh');
  await p.fill('#ask','大声朗读以下句子 « Nous sommes avec eux. » « Ils vont chez elle. »');
  await p.press('#ask','Enter');
  const card=p.locator('#thread .sentencePlayer').last();
  await card.locator('.ipaTrigger').last().click();
  await card.getByText('跟读评分',{exact:true}).last().click();
  const d=p.locator('.voiceLab'),mic=d.locator('.voiceMic');
  assert.equal(await d.locator('.voicePhrase').innerText(),'Ils vont chez elle.');
  for(const link of await d.locator('small a').all()){
   const notice=await p.request.get(url+await link.getAttribute('href'));
   assert.equal(notice.status(),200);
   assert.ok((await notice.text()).length>900);
  }
  await mic.click();
  await p.waitForFunction(()=>/开始录音|未能运行/.test(document.querySelector('.voiceLab').innerText),null,{timeout:85000});
  console.log(await d.innerText());
  assert.match(await mic.innerText(),/开始录音/);
  p.on('request',r=>{if(r.method()==='POST'&&!r.url().includes('/learner'))requests.push(r.url())});
  await mic.click();
  await p.waitForSelector('.isRecording');
  await p.waitForTimeout(2700);
  await mic.click();
  await p.waitForFunction(()=>!document.querySelector('.voiceMic').disabled,null,{timeout:46000});
  console.log(await d.innerText());
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+path.basename(process.env.FAKE_VOICE,'.wav')+'.png'});
  const result=await d.innerText();
  assert.match(result,/音素匹配/);
  if(process.env.EXPECT==='match')assert.match(result,/9 \/ 9 个可判断位置/);
  if(process.env.EXPECT==='swap')assert.match(result,/听起来像 \/v\//);
  if(process.env.EXPECT==='weak')assert.match(result,/待复听[\s\S]*请复听 \/z\//);
  if(process.env.EXPECT==='weak'||process.env.EXPECT==='swap')await d.getByText('听这一处').click();
  assert.equal(await d.locator('.soundStrip span').count()>=9,true);
  for(const width of [320,375,390,430,768,1280,1440]){
   await p.setViewportSize({width,height:844});
   assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+1),String(width));
  }
  await d.getByText('听自己',{exact:true}).click();
  await d.getByText('上一句').click();assert.match(await d.innerText(),/avec eux/);
  await d.getByText('下一句').click();assert.match(await d.innerText(),/音素匹配/);
  if(process.env.EXPECT==='match'){
   await mic.click();await p.waitForSelector('.isRecording');await p.waitForTimeout(2700);await mic.click();
   await p.waitForFunction(()=>document.querySelector('.voiceStatus').innerText.includes('上次'),null,{timeout:30000});
   assert.match(await d.innerText(),/第 2 次.*上次 100%/);
  }
  await mic.click();await p.waitForSelector('.isRecording');await p.keyboard.press('Escape');
  await d.waitFor({state:'detached'});
  assert.ok(await p.evaluate(()=>window.tracks.length>0&&window.tracks.every(t=>t.readyState==='ended')));
  if(process.env.EXPECT==='match'){
   await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}});
   await card.getByText('逐句跟读评分',{exact:true}).click();
   await mic.click();
   await p.waitForFunction(()=>document.querySelector('.voiceMic').innerText.includes('开始录音'));
   await mic.click();
   await d.getByText(/未获麦克风权限/).waitFor();
   await p.keyboard.press('Escape');
  }
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  console.log('PASS browser microphone simulation, real French ONNX, playback and navigation');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
