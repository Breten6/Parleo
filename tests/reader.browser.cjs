const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto('http://127.0.0.1:8765/#read');
  await p.selectOption('#language','zh-CN');
  await p.waitForFunction(()=>locale==='zh-CN');
    await p.selectOption('#readerMode','forvo');
    const requests=[];
    p.on('request',req=>requests.push(req.url()));
    await p.evaluate(()=>{window.open=(...args)=>{window.destination=args;};});
    await p.click('#exampleRead');
    await p.click('#readNow');
    await p.waitForFunction(()=>document.querySelector('#ipa').innerText.includes('vuz'));
    assert(!requests.some(url=>url.includes('forvo.com')||url.endsWith('/speech')));
    await p.getByText('Vous êtes ↗',{exact:true}).click();
    assert.deepEqual(await p.evaluate(()=>window.destination),['https://forvo.com/word/vous_%C3%AAtes/#fr','_blank','noopener,noreferrer']);
    await p.getByText('êtes ↗',{exact:true}).click();
    assert.equal(await p.evaluate(()=>window.destination[0]),'https://forvo.com/word/%C3%AAtes/#fr');
    await p.locator('#forvoLinks button').first().click();
    assert.match(await p.evaluate(()=>window.destination[0]),/search.*falco\/fr\//);
    await p.selectOption('#readerMode','thomas');
    await p.selectOption('#readVoice select:first-child','Thomas');
    await p.click('#readNow');
    await p.waitForFunction(()=>document.querySelector('#readAudio').currentTime>0);
    await p.waitForFunction(()=>document.querySelector('#translation').textContent.includes('女士'),null,{timeout:70000});
    assert.match(await p.innerText('#ipa'),/vuz ɛt/);
    console.log(await p.innerText('#readOutput'));
    await p.fill('#sourceText','');
    if(process.argv[2]){
      await p.setInputFiles('#readImage',process.argv[2]);
      await p.locator('#readLines .sentence').filter({hasText:/Bonjour/i}).first().locator('button').click({timeout:45000});
      assert.match(await p.innerText('#excerpt'),/Bonjour/i);
      await p.waitForFunction(()=>document.querySelector('#readAudio').currentTime>0);
      console.log(await p.innerText('#excerpt'));
    }
    await p.fill('#sourceText','你好 Bonjour !');
    await p.click('#readNow');
    assert.match(await p.innerText('#readStatus'),/请选择/);
    await p.locator('#sourceText').evaluate(el=>el.setSelectionRange(3,10));
    await p.click('#readNow');
    assert.equal(await p.innerText('#excerpt'),'Bonjour');
    await p.waitForFunction(()=>document.querySelector('#ipa').innerText.includes('ʒ'));
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await p.selectOption("#readRate","100");
    await p.waitForFunction(()=>document.querySelector("#readAudio").currentTime>0);
    assert.equal(await p.innerText("#excerpt"),"Bonjour");
    await p.click("#clearReader");
    assert(await p.isHidden("#readOutput"));
    assert.deepEqual(errors,[]);
    console.log('Reader passed');
  }finally{await browser.close();}
})();
