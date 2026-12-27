const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const url='http://127.0.0.1:18765/#chat';
  async function open(seed){
   const p=await b.newPage({viewport:{width:375,height:810}});
   p.setDefaultTimeout(6000);
   p.on('pageerror',e=>console.error(e.message));
   if(seed)await p.addInitScript(db=>{
    if(!localStorage.getItem('parleo.learning'))localStorage.setItem('parleo.learning',JSON.stringify(db));
   },seed);
   await p.goto(url);
   await p.waitForFunction(()=>/已同步|synced$/.test(document.querySelector('#historySync')?.textContent));
   return p;
  }
  const record={id:'sample',type:'lookup',title:'test',text:'text',prompt:'test',sources:[],created:1};
  const a=await open({results:{sample:record},threads:[{id:'one',messages:[{id:'first',prompt:'Bonjour',answer:{text:'Hello'}}]}],active:'one'});
  const phone=await open();
  await phone.waitForSelector('#msg-first');
  assert.equal(await phone.locator('#library .record').count(),1);
  const change=async(p,id)=>p.evaluate(id=>{
   const db=read('learning');
   db.threads[0].messages.push({id,prompt:id,answer:{text:id}});
   save('learning',db);
   window.dispatchEvent(new Event('parleo-history-change'));
  },id);
  await Promise.all([change(a,'desktop'),change(phone,'mobile')]);
  await Promise.all([a,phone].map(p=>p.waitForFunction(()=>Object.keys(read('learning').sync.hashes).length>=4)));
  const c=await open();
  assert.equal(await c.locator('#thread .bubble').count(),3);
  await a.evaluate(()=>window.learning.removeResult(read('learning').results.sample));
  await a.waitForFunction(()=>!read('learning').sync.hashes['result:sample']);
  await phone.reload();
  await phone.waitForFunction(()=>!read('learning').results.sample);
  const stale=await open({results:{sample:record},threads:[]});
  assert.equal(await stale.locator('#library .record').count(),0);
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('PASS automatic history migration, concurrent messages, deletion, stale browser and mobile layout');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
