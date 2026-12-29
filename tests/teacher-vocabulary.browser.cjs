const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],matches=[],plays=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7000);
  await page.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play;
   window.starts=0;
   HTMLMediaElement.prototype.play=async function(){
    await play.call(this);window.played=this;window.starts++;
   };
   window.open=url=>{window.forvoTest=url};
  });
  await page.route('**/reader/recordings/match',r=>{
   const items=r.request().postDataJSON().items;
   matches.push(items);
   return r.fulfill({json:items.map((_,i)=>'mock-'+i)});
  });
  // Simulate a cache hit with 6 seconds of silent PCM. Chrome still decodes and plays it.
  const wave=Buffer.alloc(44+96000);
  wave.write('RIFF');wave.writeUInt32LE(wave.length-8,4);wave.write('WAVEfmt ',8);
  wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);
  wave.writeUInt32LE(8000,24);wave.writeUInt32LE(16000,28);wave.writeUInt16LE(2,32);
  wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(96000,40);
  await page.route('**/reader/recordings/mock-*',r=>{
   plays.push(r.request().url().split('/').pop());
   return r.fulfill({body:wave,contentType:'audio/wav'});
  });
  await page.goto('http://127.0.0.1:18766/');
  await page.fill('[name=name]','owner');await page.fill('[name=password]','disposable-test');
  await page.click('form button');
  const ready=()=>page.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current()&&window.currentLessonTerms);
  await ready();
  await page.selectOption('#language','zh-CN');
  const sheets=page.locator('#thread .studySheet');
  const ask=async prompt=>{
   const n=await sheets.count();
   await page.fill('#ask',prompt);await page.click('#submitChat');
   try{await sheets.nth(n).waitFor()}catch(e){console.log(errors,await page.locator('#thread').innerText());throw e}
  };
  await ask('背诵并抄写方位介词« sur » « sous » « devant » « derrière » « dans » « près de » ，任选2个造句');
  const first=sheets.first();
  assert(await first.evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('#thread').getBoundingClientRect().top-1));
  assert.deepEqual(await first.locator('tbody .wordIpa').allTextContents(),['/syʁ/','/su/','/də.vɑ̃/','/dɛ.ʁjɛʁ/','/dɑ̃/','/pʁɛ də/']);
  assert.equal(await first.locator('li').count(),2);
  assert.match(await first.innerText(),/under[\s\S]*behind[\s\S]*我的书在桌子上。[\s\S]*我的猫在床下面。/);
  assert.equal(matches.length,0);
  for(const width of [1280,320,375,430,768,1440,390]){
   await page.setViewportSize({width,height:width>1000?1350:960});
   await first.evaluate(el=>el.scrollIntoView({block:'start'}));
   assert(await first.evaluate(el=>document.documentElement.scrollWidth<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1));
   if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/vocabulary-'+width+'.png'});
  }
  await first.locator('li').last().evaluate(el=>el.scrollIntoView({block:'end'}));
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/vocabulary-examples.png'});
  await first.locator('tbody button[lang=fr]').last().click();
  await page.waitForFunction(()=>window.played);
  assert.deepEqual(matches[0],[{text:'près de',voice:'fr-FR-Chirp3-HD-Aoede'}]);
  await first.locator('li button').first().click();
  await page.waitForFunction(()=>window.starts===2);
  assert.equal(matches[1][0].text,'Mon livre est sur la table.');
  await first.getByText('停止',{exact:true}).click();
  await first.getByText('整列循环',{exact:false}).click();
  await page.waitForFunction(()=>window.starts===3);
  assert.deepEqual(matches[2].map(x=>x.text),['sur','sous','devant','derrière','dans','près de']);
  await page.evaluate(()=>window.played.dispatchEvent(new Event('ended')));
  await page.waitForFunction(()=>window.starts===4&&document.querySelector('.studySheet tr.playing')?.innerText.includes('sous'));
  await first.getByText('停止',{exact:true}).click();
  assert.deepEqual(plays,['mock-0','mock-0','mock-0','mock-1']);
  assert(!(await page.evaluate(()=>bank.snapshot().some(([key])=>key==='près de'))));
  await first.locator('tbody tr').last().getByRole('button',{name:'加入词库 près de'}).click();
  assert.equal(await page.evaluate(()=>new Map(bank.snapshot()).get('près de')),'studied');
  await page.reload();await ready();await first.waitFor();
  assert.equal(await first.locator('tbody tr').count(),6);
  assert.equal(matches.length,3);
  await page.locator('#thread').getByText('开始背诵',{exact:true}).first().click();
  await page.getByText('显示答案',{exact:true}).click();
  assert.match(await page.locator('dialog[open]').innerText(),/sur/);
  await page.keyboard.press('Escape');
  await ask('抄写单词：cahier、livre、stylo，任选两个造句，带音标和翻译');
  assert.equal(await sheets.last().locator('li').count(),2);
  await page.selectOption('#language','en');
  await ask('Copy "chien", "livre", "cahier". Write two sentences.');
  assert.equal(await sheets.last().locator('th').first().textContent(),'French');
  await page.click('#sections a[href="#read"]');
  await page.selectOption('#readerMode','forvo');
  await page.click('#sections a[href="#chat"]');
  await sheets.last().locator('tbody button[lang=fr]').first().click();
  assert.match(await page.evaluate(()=>window.forvoTest),/forvo.com\/search\/chien\/fr/);
  assert.equal(matches.length,3);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
