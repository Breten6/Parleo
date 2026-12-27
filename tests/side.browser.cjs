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
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const calls=[];let release;
  await p.route('**/tutor/reply',r=>{
   calls.push(r.request().postDataJSON());
   if(calls.length===5)return new Promise(resolve=>{
    release=()=>resolve(r.fulfill({json:{text:'Completed'}}));
   });
   return r.fulfill({json:{text:'Quelle est ton adresse ?'}});
  });
  const ask=async(sel,text)=>{await p.fill(sel,text);await p.press(sel,'Enter')};
  await p.setViewportSize({width:1366,height:820});
  await ask('#ask','Explain French possessives');
  await p.waitForSelector('#thread .bodyText');
  assert(calls[0].detailed);
  await p.fill('#ask','Explain this sentence');
  await p.locator('#thread .bodyText').first().evaluate(el=>{
   const range=document.createRange();range.selectNodeContents(el);
   const s=getSelection();s.removeAllRanges();s.addRange(range);
  });
  await p.locator('#selectionBar').getByText('Ask in Side Chat').click();
  await ask('#sideAsk','这里为什么用 ton？');
  await p.waitForSelector('#sideLog .bodyText');
  assert.equal(calls[1].context,'Quelle est ton adresse ?');
  assert.equal(calls[1].language,'zh-CN');
  assert.equal(calls[1].turns.length,0);
  await ask('#sideAsk','再举个例子');
  await p.waitForSelector('#sideLog .bodyText:nth-of-type(4)');
  assert.equal(calls[2].turns.length,1);
  assert.equal(await p.inputValue('#ask'),'Explain this sentence');
  for(const width of [1366,375]){
   await p.setViewportSize({width,height:800});
   await p.waitForTimeout(350);
   assert(await p.evaluate(()=>{const b=document.querySelector('#sideSend').getBoundingClientRect();return b.bottom<=innerHeight&&document.elementFromPoint(b.x+10,b.y+10).closest('#sideSend')!==null}));
   await p.screenshot({path:'private/p0/screens/side-'+width+'.png'});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.locator('#sideChat').getByText('Add to Chat').click();
  await p.waitForSelector('#chatQuote');
  await p.press('#ask','Enter');
  await p.locator('#thread .bodyText').nth(1).waitFor();
  assert.equal(calls[3].context,calls[1].context);
  assert.equal(calls[3].turns.length,1);
  await p.setViewportSize({width:1366,height:800});
  await p.locator('#rail button').filter({hasText:'↗'}).first().click();
  assert.equal(await p.locator('#sideLog .bodyText').count(),2);
  await ask('#ask','Explain another sentence');
  await p.waitForTimeout(200);
  await ask('#sideAsk','Cancel this question');
  await p.waitForTimeout(200);
  assert.equal(calls.length,5);
  await p.click('#sideSend');
  await ask('#sideAsk','Explain the quotation');
  release();
  await p.locator('#sideLog .bodyText').nth(2).waitFor();
  assert.equal(calls.length,6);
  assert.equal(calls[5].prompt,'Explain the quotation');
  p.once('dialog',d=>d.accept());
  await p.locator('#sideChat').getByText('Delete',{exact:true}).click();
  assert.equal(await p.locator('#rail button').filter({hasText:'↗'}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('Selection, independent history, follow-up, mobile and main quote passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
