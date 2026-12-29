const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1280,height:840}}),errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  await p.addInitScript(()=>{window.SpeechRecognition=class{
   static async available(){return 'available'}
   processLocally=false;
   start(){if(!this.processLocally||this.lang!=='fr-FR')throw Error();this.onresult({results:[[{transcript:'Bonjour'}]]});this.onend()}
   abort(){}
  }});
  await p.goto('http://127.0.0.1:18766/');
  await p.fill('[name=name]','owner');await p.fill('[name=password]','disposable-test');await p.click('form button');
  await p.waitForFunction(()=>document.querySelector('#scope')?.options.length>1&&textbook.current());
  
  await p.waitForSelector('#teacherWelcome');
  await p.evaluate(()=>bank.importTerms(['pomme','chat']));
  await p.waitForSelector('.suggestion:has-text("Quick review")');
  assert.equal(await p.locator('#rail [data-nav]').count(),13);
  for(const width of [1280,320,375,390,430,768,1440]){
   await p.setViewportSize({width,height:width<500?690:840});
   await p.waitForTimeout(90);
   for(const id of ['ask','submitChat','attachChat']){
    const rect=await p.locator('#'+id).boundingBox();
    assert(rect&&rect.x>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=p.viewportSize().height,id+' '+width);
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(process.env.SHOTS&&[1280,390].includes(width))await p.screenshot({path:process.env.SHOTS+'/home'+width+'.png'});
   if(width===390){
    await p.click('#drawer');await p.click('.teacherNav summary');await p.click('[data-nav=grammar]');
    await p.click('#endPractice');assert(!await p.isVisible('#rail'));
   }
  }
  await p.click('.suggestion:has-text("Quick review") button:last-child');
  await p.click('#fresh');assert.equal(await p.locator('.suggestion:has-text("Quick review")').count(),0);
  await p.selectOption('#language','zh-CN');
  await p.click('#teacherMic');await p.waitForFunction(()=>$('ask').value==='Bonjour');
  assert.equal(await p.locator('#thread .bubble').count(),0);
  await p.fill('#ask','aller 的变位');await p.press('#ask','Enter');await p.waitForSelector('#thread .answer');
  await p.reload();await p.waitForSelector('#thread .answer');
  assert.equal(await p.locator('#teacherWelcome').count(),0);
  await p.click('#fresh');await p.waitForSelector('#teacherWelcome');
  await p.route('**/tutor/catalog',r=>r.abort());await p.reload();
  await p.fill('#ask','faire 的变位');await p.press('#ask','Enter');await p.waitForSelector('#thread .answer');
  assert.match(await p.innerText('#thread'),/faites/);
 
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
