const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage();
 p.setDefaultTimeout(5000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:8765/');
 await p.evaluate(()=>{
   localStorage.setItem('parleo.vocabulary',JSON.stringify('Bonjour école'));
   localStorage.setItem('parleo.masteredForms',JSON.stringify('bonjour'));
 });
 await p.reload();
 const go=async key=>{await p.click('a[href="#'+key+'"]');await p.waitForSelector('#'+key)};
 await go('library');
 assert.equal(await p.locator('#bankRows select').first().inputValue(),'master');
 await p.locator('#bankRows select').first().selectOption('revise');
 await p.reload();await p.click('#wordOptions summary');await p.click('[data-filter="revise"]');
 assert.equal(await p.innerText('#bankRows button[lang]'),'bonjour');
 await p.click('#bankRows input');
 await p.click('#sendWords');
 await p.waitForSelector('#storyTopic');
 assert.equal(await p.inputValue('#storyFocus'),'bonjour');
 await go('textbook');
 await p.selectOption('#bookUnit','7');await p.click('#useLesson');
 await p.click('#collectChapter');
 await go('library');
 await p.click('[data-filter="bankAll"]');
 assert(await p.locator('#bankRows>div').count()>2);
 await p.click('#wordEntry summary');await p.fill('#words','trèslong'.repeat(13));await p.click('#addWords button');
 await go('read');
 await p.fill('#sourceText','Bonjour madame !\nJe suis à Paris.');
 await p.locator('#readLines button').first().click();
 await p.locator('#collectWords button:enabled').first().click();
 await go('library');
 await p.fill('#bankSearch','madame');
 assert.equal(await p.locator('#bankRows select').inputValue(),'studied');
 await p.fill('#bankSearch','');
 const issues=new Set();
 for(const language of ['zh-CN','en']){
  await p.selectOption('#language',language);
  for(const width of [320,375,390,768,1280]){
   await p.setViewportSize({width,height:850});
   for(const key of ['read','textbook','library','listen']){
    await go(key);
    const found=await p.evaluate(()=>{
      const bad=[];
      const rgb=s=>s.match(/[\d.]+/g).map(Number);
      const lum=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
      for(const e of document.querySelectorAll('body *')){
        if(!e.getClientRects().length||e.tagName==='OPTION')continue;
        const rect=e.getBoundingClientRect(),s=getComputedStyle(e);
        if(rect.width<1)continue;
        const name=e.id||e.tagName;
        if(rect.right>innerWidth+1||rect.left< -1||e.clientWidth&&e.scrollWidth>e.clientWidth+2&&!e.matches('input,textarea,select'))bad.push('overflow '+name);
        if(!e.matches('select,input,textarea')&&![...e.childNodes].some(t=>t.nodeType===3&&t.textContent.trim()))continue;
        let node=e,bg;
        while(node){bg=rgb(getComputedStyle(node).backgroundColor);if(bg[3]!==0)break;node=node.parentElement;}
        if(!node)continue;
        const fg=lum(rgb(s.color)),b=lum(bg);
        const ratio=(Math.max(fg,b)+.05)/(Math.min(fg,b)+.05);
        if(ratio<4.5)bad.push('contrast '+name+' '+ratio.toFixed(2));
      }
      return bad;
    });
    found.forEach(x=>issues.add(language+' '+width+' '+key+' '+x));
    if(width===390&&language==='zh-CN')await p.screenshot({path:'/tmp/parleo-'+key+'.png'});
   }
  }
 }
 console.log([...issues].slice(0,20),errors);
 assert.equal(issues.size,0);assert.deepEqual(errors,[]);
 console.log('PASS 40 layouts + vocabulary');
 }finally{await browser.close()}
})();
