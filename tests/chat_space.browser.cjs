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
  await p.route('**/tutor/reply',route=>route.fulfill({json:{text:'Bonjour ! Je suis à Paris. Et toi ?\n'.repeat(12)}}));
  await p.fill('#ask','Tell me about Paris');await p.press('#ask','Enter');
  await p.waitForSelector('#thread .answer');
  const metrics=()=>p.evaluate(()=>{
   const {width,height}=$('thread').getBoundingClientRect();
   return {width,height,input:$('ask').offsetHeight,sendBottom:$('submitChat').getBoundingClientRect().bottom,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  for(const [width,height] of [[1366,768],[375,800],[820,900]]){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(150);
   const normal=await metrics();
   console.log(width,normal);
   assert.ok(normal.overflow<=0&&normal.sendBottom<=height);
   assert.ok(normal.height>=height*.4);
   if(width>1200)assert.ok(normal.width>1000);
   await p.click('#expandChat');
   const full=await metrics();console.log('expanded',full);
   assert.ok(full.height>normal.height&&full.width>=normal.width&&full.overflow<=0);
   if(width===1366)await p.screenshot({path:'private/p0/screens/chat-expanded.png'});
   await p.fill('#ask','Une longue question en français.\n'.repeat(8));
   assert.ok((await metrics()).input>normal.input);
   await p.fill('#ask','');
   await p.keyboard.press('Escape');
   assert.ok(!await p.evaluate(()=>$('chat').classList.contains('expanded')));
   await p.click('#chooseScope');await p.keyboard.press('Escape');
   await p.screenshot({path:'private/p0/screens/chat-space-'+width+'.png'});
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
