const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:880}});
 p.setDefaultTimeout(4000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const live=process.env.LIVE==='1';
 const go=async id=>p.click('a[href="#'+id+'"]');
 const send=async s=>{await p.fill('#ask',s);await p.press('#ask','Enter')};
 const done=async()=>p.waitForFunction(()=>document.querySelector('#submitChat')?.disabled===false,null,{timeout:live?300000:5000});
 const result=async()=>p.evaluate(()=>Object.values(read('learning').results).at(-1));
 const screen=async name=>{if(!live)await p.screenshot({path:'private/p0/screens/'+name+'.png'})};
 if(!live){
 await p.route('**/tutor/catalog',r=>r.fulfill({json:[1,2].map(u=>({unit:String(u),number:'3',title:'Cours '+u,terms:['bonjour','ami']}))}));
 await p.route('**/tutor/passages/*/*',r=>r.fulfill({json:[{id:r.request().url().split('/').at(-2),kind:'book',source:'student',pdf:10,printed:6,text:r.request().url().includes('/2/')?'La couleur est violette.':'La couleur est verte.'}]}));
 await p.route('**/listening',r=>r.fulfill({json:{status:'ready',lines:Array(4).fill(['Bonjour mon ami, tu joues au basket avec moi ce soir à Paris après le cours ?','你好！']),metrics:{total:64,coverage:0,hits:0,known_forms:[],unknown_forms:[],missing_targets:[]}}}));
 }
 await p.addInitScript(()=>localStorage.setItem('parleo.position',JSON.stringify({volume:'你好！法语 1',unit:'1',number:'3'})));
 await p.goto('http://127.0.0.1:8765/#chat');
 await p.waitForSelector('#scope option:nth-child(2)',{state:'attached'});
 await send('第三课讲了什么？');await done();
 assert.equal((await result()).scope.unit,'1');
 assert.ok((await result()).sources.length);
 if(live){
 const check=await p.evaluate(async()=>{
  const r=Object.values(read('learning').results)[0];
  const pages=await (await fetch('/tutor/passages/1/3',{headers:{'X-Parleo':'tutor'}})).json();
  return r.sources.every(s=>pages.some(x=>x.id===s.id&&x.text===s.text&&x.printed===s.printed&&x.pdf===s.pdf));
 });
 assert.ok(check);
 }else{
 await p.route('**/tutor/reply',r=>r.fulfill({json:r.request().postDataJSON().kind==='dialogue'?
 {lines:[['Bonjour !','你好！'],['Salut !','嗨！']],metrics:{total:2},status:'needs_revision'}:{text:'Extra'}}));
 await p.check('#only');await send('第三课第九百页讲了什么？');await done();
 assert.equal((await result()).sources.length,0);
 await p.uncheck('#only');await send('第三课第999页讲了什么？');await done();
 assert.match((await result()).text,/无法确认/);
 assert.doesNotMatch((await result()).text,/Extra/);
 assert.deepEqual((await result()).sources,[]);
 await send('第三课第999页有这个词吗？请解释 ordinateur。');await done();
 assert.match((await result()).text,/模型补充（非教材）[\s\S]*Extra/);
 await send('第二单元第三课讲了什么？');await done();
 await p.locator('#thread .cite').last().click();
 assert.match(await p.innerText('dialog[open]'),/violette/);await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>read('position').unit),'1');
 await screen('lesson');
 }
 await send('用这课的词写一篇关于篮球的文章');await done();
 const a=await result();assert.equal(a.type,'article');assert.equal(a.scope.unit,live?'1':'2');
 if(live){
  console.log('generated',a.status,a.metrics.total,a.lines.map(x=>x[0]).join(' '));
  assert.ok(a.lines.some(x=>/basket/i.test(x[0])));
  assert.ok(await p.evaluate(()=>{const a=Object.values(read('learning').results).at(-1);return words(a.sources[0].text).some(w=>words(a.lines.flat().join(' ')).includes(w))}));
 }
 await send('改成两人对话');await done();
 const d=await result();assert.equal(d.type,'dialogue');assert.notEqual(a.id,d.id);
 assert.deepEqual(d.scope,a.scope);assert.equal(d.strict,a.strict);
 assert.match(await p.innerText('#thread'),/B ·/);
 if(live){
  console.log('conversion',d.status,d.metrics.total,d.lines.map(x=>x[0]).join(' '));
  assert.ok(d.lines.some(([fr])=>/basket/i.test(fr)));
  assert.notDeepEqual(d.lines.map(x=>x[0]),a.lines.map(x=>x[0]));
  for(const r of [a,d]){
   assert.equal(r.status,'ready');assert.ok(r.metrics.total>=60&&r.metrics.total<=100);
  }
 }
 await go('listen');await p.click('#listen .archive summary');await p.locator('#listen .record').last().click();await p.click('dialog .backChat');
 assert.equal(await p.evaluate(()=>location.hash),'#chat');
 assert.deepEqual(errors,[]);
 console.log('Pass',live?'live':'fixture',a.metrics.total);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
